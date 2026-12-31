import json
import pytest

def test_symptom_analyzer_empty_input(client, patient_headers):
    """Empty symptom input must be rejected with 400 validation error."""
    res = client.post('/api/ai/analyze-symptoms', json={"symptoms": []}, headers=patient_headers)
    assert res.status_code == 400
    data = res.get_json()
    assert data['success'] is False
    assert data['error']['code'] == 'MISSING_SYMPTOMS'

def sample_assessment():
    return {
        "severity": "low", "seek_emergency": False, "urgency": "Consult a clinician",
        "severity_explanation": "The cause of headache and fatigue is unclear.",
        "possible_conditions": [],
        "recommendations": ["Discuss symptom onset with a clinician."],
        "warning_signs": ["Sudden severe headache"],
    }


def test_symptom_analyzer_valid_input(client, patient_headers, monkeypatch):
    """The model receives the current report, including only opted-in history."""
    reports = []

    def respond(prompt, report):
        reports.append(json.loads(report))
        return sample_assessment(), "test-model"

    monkeypatch.setattr("routes.ai.call_groq_json", respond)
    payload = {
        "symptoms": [" mild headache ", "fatigue"], "duration": "2 days",
        "severity": "mild", "course": "worsening",
        "history": {"allergies": ["pollen"], "name": "Test"},
    }
    for enabled in (False, True):
        payload['include_context'] = enabled
        res = client.post('/api/ai/analyze-symptoms', json=payload, headers=patient_headers)
        assert res.status_code == 200
        data = res.get_json()
        assert data['severity'] == 'low'
        assert data['possible_conditions'] == []
        assert data['recommendations'] == sample_assessment()['recommendations']
        assert data['disclaimer']
        assert data['seek_emergency'] is False
    assert reports[0] == dict(symptoms=['mild headache', 'fatigue'], duration='2 days',
                              severity='mild', course='worsening')
    assert reports[1] == dict(reports[0], history={"allergies": ["pollen"]})


@pytest.mark.parametrize("result", [
    None, {}, {"severity": "low"}, dict(sample_assessment(), recommendations="rest"),
    dict(sample_assessment(), possible_conditions=[{"name": "Unknown"}]),
    dict(sample_assessment(), seek_emergency="false"),
])
def test_no_fabricated_diagnosis(client, patient_headers, monkeypatch, result):
    monkeypatch.setattr("routes.ai.call_groq_json", lambda *_: (result, None))
    res = client.post('/api/ai/analyze-symptoms', json={"symptoms": ["knee pain"]},
                      headers=patient_headers)
    assert res.status_code == 503
    assert "possible_conditions" not in res.get_json()


def test_do_not_downgrade_severe_symptoms(client, patient_headers, monkeypatch):
    monkeypatch.setattr("routes.ai.call_groq_json", lambda *_: (sample_assessment(), None))
    res = client.post('/api/ai/symptoms', json={"symptoms": ["headache"], "severity": "severe"},
                      headers=patient_headers)
    assert res.status_code == 503


def test_negated_symptom_and_emergency_override(client, patient_headers, monkeypatch):
    monkeypatch.setattr("routes.ai.call_groq_json", lambda *_: (sample_assessment(), None))
    res = client.post('/api/ai/symptoms', json={"symptoms": ["no chest pain", "fatigue"]},
                      headers=patient_headers)
    assert res.get_json()['seek_emergency'] is False
    monkeypatch.setattr("routes.ai.call_groq_json", lambda *_: ({"seek_emergency": True}, None))
    res = client.post('/api/ai/symptoms', json={"symptoms": ["sudden collapse"]},
                      headers=patient_headers)
    assert res.get_json()['severity'] == 'critical'


@pytest.mark.parametrize("symptom", ["severe chest pain", "difficulty breathing", "I can’t breathe",
                                     "slurred speech", "sudden one-sided weakness"])
def test_symptom_analyzer_emergency_red_flags(client, patient_headers, monkeypatch, symptom):
    def unexpected_call(*args):
        pytest.fail("Emergency guidance must not wait for AI")

    monkeypatch.setattr("routes.ai.call_groq_json", unexpected_call)
    res = client.post('/api/ai/analyze-symptoms', json={"symptoms": [symptom]},
                      headers=patient_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['seek_emergency'] is True
    assert data['severity'] == 'critical'
    assert 'emergency' in data['urgency'].lower()
    assert not data['possible_conditions']
    assert not data['otc_suggestions']


def test_report_analyzer_empty_input(client, patient_headers):
    """Empty report text must return 400 without fabricating fake biomarkers."""
    res = client.post('/api/ai/analyze-report', json={"text": ""}, headers=patient_headers)
    assert res.status_code == 400
    data = res.get_json()
    assert data['success'] is False
    assert data['error']['code'] == 'EMPTY_DOCUMENT'

def test_report_analyzer_biomarker_extraction(client, patient_headers):
    """Medical text with lab values must be parsed with reference ranges and date."""
    lab_text = """
    CENTRAL PATHOLOGY CLINIC
    Date: 2026-05-12
    Patient: John Doe
    Haemoglobin: 13.8 g/dL
    WBC Count: 7200 cells/uL
    Fasting Blood Sugar: 95 mg/dL
    """
    res = client.post('/api/ai/analyze-report', json={
        "text": lab_text,
        "file_name": "CBC_Report_May2026.pdf"
    }, headers=patient_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    analysis = data['analysis']
    assert analysis['report_date'] == '2026-05-12'
    extracted = analysis['extracted_values']
    assert len(extracted) >= 2
    params = [v['parameter'] for v in extracted]
    assert any('Haemoglobin' in p for p in params)

def test_ai_feedback_analysis(client, patient_headers):
    """Feedback endpoint must classify sentiment and urgency."""
    res = client.post('/api/ai/feedback', json={
        "text": "The digital passport makes sharing records with my cardiologist very fast and easy!",
        "type": "care_experience"
    }, headers=patient_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    assert data['feedback_analysis']['sentiment'] == 'positive'

def test_ai_emergency_guidance(client, patient_headers):
    """Emergency guidance must provide immediate life safety instructions."""
    res = client.post('/api/ai/emergency', json={
        "query": "Patient experiencing sudden chest constriction and dizziness"
    }, headers=patient_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    triage = data['emergency_triage']
    assert triage['is_critical'] is True
    assert len(triage['immediate_steps']) > 0

def test_ai_report_generator(client, patient_headers):
    """Health summary generator must return consolidated report."""
    res = client.post('/api/ai/report', json={
        "patientId": "mock-patient-uid-001",
        "sources": ["vitals", "records", "medications"]
    }, headers=patient_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    assert 'report' in data
