const patterns = {
  Head: /head(?:ache)?s?|migraine|eyes?|ears?|earache|nose|sinus|face|jaw|teeth|toothache|mouth/,
  Neck: /neck|throat/,
  Chest: /chest|breast|cough(?:ing)?|wheezing|breath(?:ing)?|breathe|lungs?/,
  Abdomen: /abdomen|abdominal|belly|stomach(?:ache)?|bloating|nausea|vomiting|diarrhea|constipation/,
  Back: /back(?:ache)?|spine|lumbar/,
  Pelvis: /pelvis|pelvic|groin|hips?/,
  Shoulder: /shoulders?/,
  Arm: /arms?|forearms?/,
  Elbow: /elbows?/,
  Hand: /hands?|fingers?|thumbs?/,
  Wrist: /wrists?/,
  Leg: /legs?|shins?/,
  Thigh: /thighs?/,
  Calf: /calf|calves/,
  Knee: /knees?/,
  Ankle: /ankles?/,
  Foot: /feet|foot|toes?/,
}

export function findRegions(symptoms) {
  const regions = new Set()
  for (const symptom of symptoms) {
    for (const part of symptom.toLowerCase().split(/[,;]|\b(?:and|but)\b/)) {
      if (/^\s*(?:i have |i feel )?(?:no|without|denies|not)\b/.test(part)) continue
      for (const [name, pattern] of Object.entries(patterns)) {
        if (!new RegExp('\\b(?:' + pattern.source + ')\\b').test(part)) continue
        const side = part.match(/\b(left|right)\b/)?.[0]
        const paired = ['Shoulder', 'Arm', 'Elbow', 'Hand', 'Wrist', 'Leg', 'Thigh', 'Calf', 'Knee', 'Ankle', 'Foot'].includes(name)
        regions.add(side && paired ? side + ' ' + name.toLowerCase() : name)
      }
    }
  }
  return [...regions]
}
