export const STAGE_BACKDROPS = {
  'template-01': require('../assets/stage-bgs/template-01.jpg'),
  'template-02': require('../assets/stage-bgs/template-02.jpg'),
  'template-03': require('../assets/stage-bgs/template-03.jpg'),
  'template-04': require('../assets/stage-bgs/template-04.jpg'),
  'template-05': require('../assets/stage-bgs/template-05.jpg'),
  'template-06': require('../assets/stage-bgs/template-06.jpg'),
  'template-07': require('../assets/stage-bgs/template-07.jpg'),
  'template-08': require('../assets/stage-bgs/template-08.jpg'),
  'template-09': require('../assets/stage-bgs/template-09.jpg'),
  'template-10': require('../assets/stage-bgs/template-10.jpg'),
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

  if (id.includes('template-10') || id.includes('storybook-10') || id.includes('lotus-temple-animated')) return 'template-10';
  if (id.includes('template-09') || id.includes('editorial-09') || id.includes('black-gold-editorial')) return 'template-09';
  if (id.includes('template-08') || id.includes('jaipur-08') || id.includes('royal-jaipur')) return 'template-08';
  if (id.includes('template-07') || id.includes('mughal-07') || id.includes('mughal-archway')) return 'template-07';
  if (id.includes('06') || id.includes('terrace') || id.includes('lakeside')) return 'template-06';
  if (id.includes('01') || id.includes('wedding-01') || id.includes('classic-01') || id.includes('navy')) return 'template-01';
  if (id.includes('02') || id.includes('royal-02') || id.includes('mehfil') || id.includes('lake') || id.includes('anniversary') || id.includes('golden-botanical')) return 'template-02';
  if (id.includes('03') || id.includes('nikah') || id.includes('emerald') || id.includes('thirumanam') || id.includes('temple') || id.includes('garden-03')) return 'template-03';
  if (id.includes('04') || id.includes('paper-palace') || id.includes('udaipur')) return 'template-04';
  if (id.includes('05') || id.includes('golden-veil') || id.includes('south-indian') || id.includes('tanjore')) return 'template-05';
  if (id.includes('valentine')) return 'valentine';
  if (id.includes('birthday') || id.includes('bday')) return 'birthday';
  if (id.includes('date')) return 'date-planner';
  return 'template-01';
}

export function getStageBackdropSource(templateOrId) {
  if (
    templateOrId &&
    typeof templateOrId === 'object' &&
    typeof templateOrId.stageBackdropUrl === 'string' &&
    (templateOrId.stageBackdropUrl.startsWith('https://') || templateOrId.stageBackdropUrl.startsWith('http://'))
  ) {
    return { uri: templateOrId.stageBackdropUrl };
  }
  const key = resolveStageBackdropKey(templateOrId);
  return STAGE_BACKDROPS[key] || STAGE_BACKDROPS['template-01'];
}

export function resolveWebsiteTemplateRoute(templateOrId) {
  if (templateOrId && typeof templateOrId === 'object' && typeof templateOrId.liveDemoUrl === 'string' && templateOrId.liveDemoUrl.trim()) {
    return templateOrId.liveDemoUrl.trim();
  }
  const key = resolveStageBackdropKey(templateOrId);
  return `/${key}`;
}
