const patterns = {
  Head: /head(?:ache)?s?|migraine|eyes?|ears?|earache|nose|sinus|face|jaw|teeth|toothache|mouth/,
  Neck: /neck|throat/,
  Chest: /chest|breast|cough(?:ing)?|wheezing|breath(?:ing)?|breathe|lungs?/,
  Abdomen: /abdomen|abdominal|belly|stomach(?:ache)?|bloating|nausea|vomiting|diarrhea|constipation/,
  Back: /back(?:ache)?|spine|lumbar/,
  Pelvis: /pelvis|pelvic|groin|hips?/,
  Shoulder: /shoulders?/,
  Arm: /arms?|forearms?|elbows?/,
  Hand: /hands?|wrists?|fingers?|thumbs?/,
  Leg: /legs?|thighs?|calf|calves|shins?/,
  Knee: /knees?/,
  Foot: /feet|foot|ankles?|toes?/,
}

export function findRegions(symptoms) {
  const regions = new Set()
  for (const symptom of symptoms) {
    for (const part of symptom.toLowerCase().split(/[,;]|\b(?:and|but)\b/)) {
      if (/^\s*(?:i have |i feel )?(?:no|without|denies|not)\b/.test(part)) continue
      for (const [name, pattern] of Object.entries(patterns)) {
        if (!new RegExp('\\b(?:' + pattern.source + ')\\b').test(part)) continue
        const side = part.match(/\b(left|right)\b/)?.[0]
        const paired = ['Shoulder', 'Arm', 'Hand', 'Leg', 'Knee', 'Foot'].includes(name)
        regions.add(side && paired ? side + ' ' + name.toLowerCase() : name)
      }
    }
  }
  return [...regions]
}
