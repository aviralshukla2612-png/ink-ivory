export const STAGE_BACKDROPS = {
  'template-01': require('../assets/stage-bgs/template-01.jpg'),
  'template-02': require('../assets/stage-bgs/template-02.jpg'),
  'template-03': require('../assets/stage-bgs/template-03.jpg'),
  'template-04': require('../assets/stage-bgs/template-04.jpg'),
  'template-05': require('../assets/stage-bgs/template-05.jpg'),
  valentine: require('../assets/stage-bgs/valentine.jpg'),
  birthday: require('../assets/stage-bgs/birthday.jpg'),
  'date-planner': require('../assets/stage-bgs/date-planner.jpg'),
};

export function resolveStageBackdropKey(templateOrId) {
  const rawId =
    typeof templateOrId === 'string'
      ? templateOrId
      : templateOrId?.id || templateOrId?.templateId || templateOrId?.slug || '';
  const id = String(rawId).toLowerCase();

  if (id.includes('01') || id.includes('wedding-01') || id.includes('classic-01')) return 'template-01';
  if (id.includes('02') || id.includes('royal-02') || id.includes('mehfil')) return 'template-02';
  if (id.includes('03') || id.includes('nikah') || id.includes('emerald')) return 'template-03';
  if (id.includes('04') || id.includes('paper-palace')) return 'template-04';
  if (id.includes('05') || id.includes('golden-veil')) return 'template-05';
  if (id.includes('valentine')) return 'valentine';
  if (id.includes('birthday') || id.includes('bday')) return 'birthday';
  if (id.includes('date')) return 'date-planner';
  return 'template-01';
}

export function getStageBackdropSource(templateOrId) {
  const key = resolveStageBackdropKey(templateOrId);
  return STAGE_BACKDROPS[key] || STAGE_BACKDROPS['template-01'];
}

export function resolveWebsiteTemplateRoute(templateOrId) {
  const key = resolveStageBackdropKey(templateOrId);
  return `/${key}`;
}
