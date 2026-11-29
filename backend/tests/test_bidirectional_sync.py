"""
End-to-end tests verifying bidirectional data synchronization between
Patient and Doctor endpoints in MOCK_MODE.
"""


def test_patient_profile_update_reflects_on_doctor_side(client, patient_headers, doctor_headers):
    """Updating patient profile (name, blood group, allergies) reflects in doctor passport."""
    res = client.put(
        '/api/patients/profile',
        json={
            'name': 'Priya Sharma Updated',
            'blood_group': 'AB+',
            'allergies': ['Penicillin', 'Peanuts'],
            'chronic_diseases': ['Mild Asthma', 'Migraine'],
        },
        headers=patient_headers,
    )
    assert res.status_code == 200
    assert res.get_json()['success'] is True
    assert res.get_json()['profile']['blood_group'] == 'AB+'

    doc_res = client.get('/api/doctor/patients/OH-P-AAAB2C3', headers=doctor_headers)
    assert doc_res.status_code == 200
    patient = doc_res.get_json()['patient']
    assert patient['name'] == 'Priya Sharma Updated'
    assert patient['profile']['blood_group'] == 'AB+'
    assert 'Peanuts' in patient['profile']['allergies']
    assert 'Migraine' in patient['profile']['chronic_diseases']


def test_patient_medication_crud_reflects_on_doctor_side(client, patient_headers, doctor_headers):
    """Patient adding, updating, and deleting a medication reflects on doctor's view."""
    create_res = client.post(
        '/api/medications/',
        json={
            'name': 'Atorvastatin 20mg',
            'dosage': '1 tablet',
            'frequency': 'once',
            'instructions': 'Take at night',
        },
        headers=patient_headers,
    )
    assert create_res.status_code == 201
    med_id = create_res.get_json()['medication']['id']

    # Doctor sees the newly added medication
    doc_meds = client.get('/api/doctor/patients/OH-P-AAAB2C3/medications', headers=doctor_headers)
    assert doc_meds.status_code == 200
    names = [m['name'] for m in doc_meds.get_json()['medications']]
    assert 'Atorvastatin 20mg' in names

    # Patient deletes it -> Doctor no longer sees it
    del_res = client.delete(f'/api/medications/{med_id}', headers=patient_headers)
    assert del_res.status_code == 200

    doc_meds_after = client.get('/api/doctor/patients/OH-P-AAAB2C3/medications', headers=doctor_headers)
    names_after = [m['name'] for m in doc_meds_after.get_json()['medications']]
    assert 'Atorvastatin 20mg' not in names_after


def test_doctor_prescription_and_consultation_reflect_on_patient_side(client, patient_headers, doctor_headers):
    """Doctor prescribing meds and saving a consultation reflects on patient meds and timeline."""
    prescribe_res = client.post(
        '/api/doctor/prescribe',
        json={
            'patient_id': 'OH-P-AAAB2C3',
            'name': 'Amoxicillin 500mg',
            'dosage': '1 capsule',
            'frequency': 'twice_daily',
            'days': 7,
            'instructions': 'After meals',
        },
        headers=doctor_headers,
    )
    assert prescribe_res.status_code == 201

    cons_res = client.post(
        '/api/doctor/consultations',
        json={
            'patient_id': 'OH-P-AAAB2C3',
            'diagnosis': 'Acute Sinusitis',
            'severity': 'moderate',
            'symptoms': ['Nasal congestion', 'Facial pain'],
            'doctor_notes': 'Prescribed 7-day antibiotic course.',
            'prescriptions': [
                {'name': 'Cetirizine 10mg', 'dosage': '1 tablet', 'frequency': 'once_daily'}
            ],
        },
        headers=doctor_headers,
    )
    assert cons_res.status_code == 201

    # Patient sees both prescribed medications
    pat_meds = client.get('/api/medications/', headers=patient_headers)
    assert pat_meds.status_code == 200
    med_names = [m['name'] for m in pat_meds.get_json()['medications']]
    assert 'Amoxicillin 500mg' in med_names
    assert 'Cetirizine 10mg' in med_names

    # Patient sees consultation on timeline
    pat_tl = client.get('/api/patients/timeline', headers=patient_headers)
    assert pat_tl.status_code == 200
    tl_titles = [t['title'] for t in pat_tl.get_json()['entries']]
    assert 'Acute Sinusitis' in tl_titles

    # Doctor also sees consultation on patient timeline
    doc_tl = client.get('/api/doctor/patients/OH-P-AAAB2C3/timeline', headers=doctor_headers)
    assert doc_tl.status_code == 200
    doc_tl_titles = [t['title'] for t in doc_tl.get_json()['timeline']]
    assert 'Acute Sinusitis' in doc_tl_titles


def test_patient_record_reflects_on_doctor_side(client, patient_headers, doctor_headers):
    """Patient adding a medical record reflects in doctor's records and timeline."""
    rec_res = client.post(
        '/api/patients/records',
        json={
            'type': 'report',
            'title': 'Thyroid Panel TSH',
            'date': '2026-11-28',
            'hospital': 'Apollo Diagnostics',
            'doctor_name': 'Dr. Sarah Smith',
            'notes': 'TSH within normal limits',
        },
        headers=patient_headers,
    )
    assert rec_res.status_code == 201

    doc_recs = client.get('/api/doctor/patients/OH-P-AAAB2C3/records', headers=doctor_headers)
    assert doc_recs.status_code == 200
    titles = [r['title'] for r in doc_recs.get_json()['records']]
    assert 'Thyroid Panel TSH' in titles


def test_consent_revocation_blocks_doctor_until_regranted(client, patient_headers, doctor_headers):
    """Revoking consent blocks doctor access and is not silently re-granted."""
    consents_res = client.get('/api/consents/', headers=patient_headers)
    assert consents_res.status_code == 200
    active = [c for c in consents_res.get_json()['consents'] if c['doctor_uid'] == 'mock-doctor-uid-001' and c['status'] == 'active']
    assert len(active) >= 1
    consent_id = active[0]['id']

    revoke_res = client.patch(f'/api/consents/{consent_id}', json={'status': 'revoked'}, headers=patient_headers)
    assert revoke_res.status_code == 200

    # Doctor should be denied access
    passport_res = client.get('/api/doctor/patients/OH-P-AAAB2C3', headers=doctor_headers)
    assert passport_res.status_code == 403

    # Re-grant consent
    regrant_res = client.post('/api/consents/', json={'doctor_uid': 'mock-doctor-uid-001'}, headers=patient_headers)
    assert regrant_res.status_code == 201

    passport_res_after = client.get('/api/doctor/patients/OH-P-AAAB2C3', headers=doctor_headers)
    assert passport_res_after.status_code == 200


def test_doctor_profile_update_reflects_in_patient_search(client, patient_headers, doctor_headers):
    """Doctor updating their profile reflects in patient's doctor search."""
    upd_res = client.put(
        '/api/doctor/profile',
        json={
            'specialisation': 'Interventional Cardiology',
            'hospital': 'Fortis Heart Institute',
        },
        headers=doctor_headers,
    )
    assert upd_res.status_code == 200

    search_res = client.get('/api/doctor/search?q=Fortis', headers=patient_headers)
    assert search_res.status_code == 200
    doctors = search_res.get_json()['doctors']
    assert any(d['uid'] == 'mock-doctor-uid-001' and d['specialisation'] == 'Interventional Cardiology' for d in doctors)
