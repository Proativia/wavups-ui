// @wavups/ui: design system das plataformas WavUps (Carta náutica).
// CSS: importe "@wavups/ui/css/index.css" e o tema do produto "@wavups/ui/css/products/<produto>.css".

export { PRODUCT_THEMES, BRAND_GRADIENT, CHART, RADIUS, SEA_STATES, WAVE_CUT_PATH, EASE_OUT, EASE_SWELL } from './generated/brand';
export type { ProductId, ProductTheme } from './generated/brand';

export { seaState, waitLevel, formatWait, rulerModel, hourBars, SEA_LABEL } from './lib/sea';
export type { SeaState, SeaThresholds, RulerModel, RulerOptions, RulerTick, RulerZone } from './lib/sea';
export { norm, matches, initials } from './lib/text';
export { greetingFor, greetingTitle, firstNameOf, dayLabel } from './lib/greeting';
export { DEFAULT_PREFS, PREFS_STORAGE_KEY, parsePrefs, shouldCelebrate } from './lib/prefs';
export type { ExperiencePrefs, CelebrationLevel, CelebrationSize } from './lib/prefs';
export { contourPaths, wavePath } from './lib/shapes';
export {
  SOUNDS,
  SOUND_IDS,
  NOTIFICATION_SOUND,
  SOUND_TRIM,
  SOUND_LENGTH,
  CHRISTMAS_SOUND_NAMES,
  CHRISTMAS_SOUND_TRIM,
  CHRISTMAS_SOUND_LENGTH,
  soundForNotification,
  soundName,
  soundSeason,
  setSoundSeason,
  setChristmasVoice,
  playSound,
  startRingtone,
  renderSound,
} from './lib/sounds';
export { isChristmasSeason, activeSeason } from './lib/season';
export { nextSleighDelay, parseSleighLog, recordSleigh, sleighDay, SLEIGH_MAX_PER_DAY, SLEIGH_GAP_MS } from './lib/sleigh';
export type { SleighLog } from './lib/sleigh';
export type { Season } from './lib/season';
export type { SoundId, SoundInfo, PlayOptions } from './lib/sounds';

export { ProductMark, Lockup, SeasonalMark, VisuallyHidden, cx } from './components/brand';
export { SantaHat, ChristmasSleigh, SANTA_HAT } from './components/seasonal';
export type { ChristmasSleighProps } from './components/seasonal';
export type { ProductMarkProps, LockupProps, MarkVariant } from './components/brand';
export { SeaChip, WaveGlyph, Tag, Avatar, Kbd, avatarTone } from './components/signals';
export type { SeaChipProps, TagProps, AvatarProps } from './components/signals';
export { PageHeader, DayHeader, DayGrid, SectionCard, SoundingRuler, HourBars, TideBand, QueueList, DayTimeline, FigureRow, GoalMeter } from './components/dashboard';
export type {
  PageHeaderProps,
  DayHeaderProps,
  DayGridProps,
  SectionCardProps,
  SoundingRulerProps,
  HourBarsProps,
  TideBandProps,
  QueueItemData,
  QueueListProps,
  TimelineEntry,
  DayTimelineProps,
  Figure,
  GoalMeterProps,
} from './components/dashboard';
export { AppSidebar } from './components/sidebar';
export { ScrollArea } from './components/scroll-area';
export type { ScrollAreaProps } from './components/scroll-area';
export { HeaderSearch } from './components/header';
export type { HeaderSearchProps } from './components/header';
export type { AppSidebarProps, NavGroup, NavItem, LinkComponent, LinkProps } from './components/sidebar';
export { EmptyState, ErrorState, WaveLoader, Skeleton, BayArt } from './components/states';
export type { EmptyStateProps, ErrorStateProps, WaveLoaderProps } from './components/states';
export { ExperienceProvider, ExperiencePreferences, WaveToaster, useExperience, useCelebrate, useSound } from './components/experience';
export type { ExperienceProviderProps, CelebrateInput } from './components/experience';
export { Select, OptionDot } from './components/select';
export type { SelectProps, SelectOption } from './components/select';
