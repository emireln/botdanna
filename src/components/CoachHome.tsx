// The coach's home: today's plan, one line about what the learner is working on, four ways to start, a few questions to
// start from, and the recent chats. The rest sits under folds that stay closed until they are opened: the other ways to
// work, the role-play scenes and the words saved. It is what a learner sees before a chat starts.
import type { ComponentType } from 'react';
import { ArrowRight, BookOpen, ListChecks, Languages, MessageCircle, Mic, PenLine, Radio, RefreshCw, Target, Users } from 'lucide-react';
import { coachMode, COACH_MODES, type CoachMode, type CoachModeId, type ModeIcon } from '../lib/coachModes';
import { LIVE_TALK_ENABLED } from '../lib/features';
import { roleplayModeId, SCENARIOS } from '../lib/scenarios';
import { tn } from '../lib/i18n';
import { useT } from '../lib/i18n/react';
import { daysUntil } from '../lib/progress';
import type { SavedWord } from '../lib/savedWords';
import { todayPlan, type PlanItem } from '../lib/todayPlan';
import { SKILL_LABEL, type Goal, type Level, type Skill, type TutorChatRow } from '../lib/types';

const ICONS: Record<ModeIcon, ComponentType<{ 'aria-hidden'?: boolean }>> = {
  chat: MessageCircle,
  people: Users,
  pen: PenLine,
  mic: Mic,
  live: Radio,
  target: Target,
  rule: ListChecks,
  words: Languages,
  book: BookOpen,
  repeat: RefreshCw,
};

/** The ways to work shown at once. The others sit under "More ways to work", so the home is not a long list of choices. */
const MAIN_MODES: readonly CoachModeId[] = ['chat', 'writing', 'speaking', 'exam'];

/** How many saved words the home lists. The rest are kept, and the count says how many there are. */
const WORDS_SHOWN = 8;

export interface CoachHomeProps {
  level: Level;
  goal: Goal;
  targetScore: number;
  examDate: string | null;
  examName: string | null;
  /** The latest score in each skill, out of 100. */
  skills: Partial<Record<Skill, number>>;
  /** How many answers are waiting for review, saved words included. */
  reviewCount: number;
  /** The words the coach saved for review, in alphabetical order. */
  savedWords: readonly SavedWord[];
  /** Whole days since the last writing check, or null when there has been none. */
  daysSinceWriting: number | null;
  /** The newest chats that are not archived. */
  recentChats: TutorChatRow[];
  /** A few questions to start from, picked for this visit. */
  starters: string[];
  busy: boolean;
  onMode: (id: CoachModeId) => void;
  onOpenChat: (id: string) => void;
  onStarter: (text: string) => void;
  onNavigate: (to: string) => void;
}

export function CoachHome({
  level,
  goal,
  targetScore,
  examDate,
  examName,
  skills,
  reviewCount,
  savedWords,
  daysSinceWriting,
  recentChats,
  starters,
  busy,
  onMode,
  onOpenChat,
  onStarter,
  onNavigate,
}: CoachHomeProps) {
  const t = useT();
  const scored = (Object.keys(skills) as Skill[]).filter((skill) => typeof skills[skill] === 'number');
  const weakest = scored.length > 0 ? scored.reduce((low, skill) => ((skills[skill] ?? 0) < (skills[low] ?? 0) ? skill : low), scored[0]) : null;
  const days = examDate ? daysUntil(examDate) : null;
  const goalText = goal === 'toefl' ? t('the TOEFL iBT, target {score}', { score: targetScore }) : t('general English');
  const plan = todayPlan({ reviewCount, savedWords: savedWords.length, examDays: days, weakest, daysSinceWriting });

  // Each step of the plan says what it is for, in the words the learner reads.
  const planText = (item: PlanItem): { title: string; detail: string } => {
    switch (item.id) {
      case 'review':
        return {
          title: tn('Review {count} answer', 'Review {count} answers', item.count ?? 0, { count: item.count ?? 0 }),
          detail: t('Missed answers and saved words come back here before you forget them.'),
        };
      case 'exam':
        return { title: t('Practise one exam task'), detail: t('Your exam is close: one task, scored like the real one.') };
      case 'write':
        return { title: t('Check a short text you wrote'), detail: t('Write a few sentences, then take the fixes you agree with.') };
      case 'skill':
        return {
          title: t('Practise {skill}', { skill: t(SKILL_LABEL[weakest ?? 'writing']) }),
          detail: t('Your weakest skill right now.'),
        };
      case 'words':
        return {
          title: tn('Quiz yourself on {count} saved word', 'Quiz yourself on {count} saved words', item.count ?? 0, { count: item.count ?? 0 }),
          detail: t('The coach asks about the words you saved.'),
        };
      default:
        return { title: t('Learn five words for your level'), detail: t('New words, with examples you can save.') };
    }
  };

  const runPlan = (item: PlanItem) => {
    const { action } = item;
    if (action.kind === 'mode') onMode(action.mode);
    else if (action.kind === 'navigate') onNavigate(action.to);
    else if (action.kind === 'skill') onStarter(t('Help me improve my weakest skill, {skill}, with a short practice.', { skill: t(SKILL_LABEL[action.skill]) }));
    else onStarter(t('Quiz me on the words I saved, one at a time.'));
  };

  const practiseWeakest = () =>
    onStarter(
      weakest
        ? t('Help me improve my weakest skill, {skill}, with a short practice.', { skill: t(SKILL_LABEL[weakest]) })
        : t('Plan my next 15 minutes of study'),
    );

  const modeCard = (mode: CoachMode) => {
    const Icon = ICONS[mode.icon];
    return (
      <button key={mode.id} type="button" className={`mode-card${mode.id === 'chat' ? ' mode-card--free' : ''}`} onClick={() => onMode(mode.id)} disabled={busy}>
        <span className={`mode-card__icon mode-card__icon--${mode.icon}`}>
          <Icon aria-hidden={true} />
        </span>
        <span className="mode-card__title">{t(mode.title)}</span>
        <span className="mode-card__blurb">{t(mode.blurb)}</span>
      </button>
    );
  };

  const mainModes = MAIN_MODES.map((id) => coachMode(id));
  const moreModes = COACH_MODES.filter((mode) => !MAIN_MODES.includes(mode.id) && (mode.id !== 'live' || LIVE_TALK_ENABLED));

  return (
    <section className="coach-home" aria-label={t('Your coach')}>
      <div className="coach-home__hero">
        <h2 className="coach-home__title">{t('What would you like to work on?')}</h2>
        <p className="coach-home__lead">{t('Level {level}, studying for {goal}.', { level, goal: goalText })}</p>
      </div>

      <div className="coach-home__status">
        <button type="button" className="coach-home__stat" onClick={() => onNavigate('/setup')}>
          <span className="coach-home__stat-label">{examName || t('Your exam')}</span>
          <strong>
            {days === null
              ? t('Set a date')
              : days > 0
                ? tn('{count} day left', '{count} days left', days, { count: days })
                : days === 0
                  ? t('Today')
                  : t('Passed')}
          </strong>
        </button>
        <button type="button" className="coach-home__stat" onClick={practiseWeakest} disabled={busy}>
          <span className="coach-home__stat-label">{t('Weakest skill')}</span>
          <strong>{weakest ? `${t(SKILL_LABEL[weakest])} · ${Math.round(skills[weakest] ?? 0)}` : t('Not tested yet')}</strong>
        </button>
        <button type="button" className="coach-home__stat" onClick={() => onMode('review')} disabled={busy}>
          <span className="coach-home__stat-label">{t('Answers to review')}</span>
          <strong>{reviewCount}</strong>
        </button>
      </div>

      <section className="today-plan" aria-labelledby="today-plan-title">
        <h3 className="coach-home__label" id="today-plan-title">
          {t('Your plan for today')}
        </h3>
        <ul className="today-plan__list">
          {plan.map((item) => {
            const copy = planText(item);
            return (
              <li key={item.id}>
                <button type="button" className={`plan-item${item.urgent ? ' plan-item--urgent' : ''}`} onClick={() => runPlan(item)} disabled={busy}>
                  <span className="plan-item__text">
                    <span className="plan-item__title">{copy.title}</span>
                    <span className="plan-item__detail">{copy.detail}</span>
                  </span>
                  {item.urgent && <span className="plan-item__tag">{t('Now')}</span>}
                  <ArrowRight className="plan-item__go" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mode-grid">{mainModes.map(modeCard)}</div>

      <details className="home-fold">
        <summary>
          <span className="coach-home__label">{t('More ways to work')}</span>
          <span className="home-fold__count">{moreModes.length}</span>
        </summary>
        <div className="mode-grid">{moreModes.map(modeCard)}</div>
      </details>

      {starters.length > 0 && (
        <div className="coach-home__ask">
          <div className="suggest">
            {starters.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => onStarter(t(suggestion))} disabled={busy}>
                {t(suggestion)}
              </button>
            ))}
          </div>
        </div>
      )}

      <details className="home-fold">
        <summary>
          <span className="coach-home__label">{t('Role-play scenes')}</span>
          <span className="home-fold__count">{SCENARIOS.length}</span>
        </summary>
        <div className="roleplay-grid">
          {SCENARIOS.map((scene) => (
            <button key={scene.id} type="button" className="roleplay-card" onClick={() => onMode(roleplayModeId(scene.id))} disabled={busy}>
              <span className="roleplay-card__title">{t(scene.title)}</span>
              <span className="roleplay-card__with">{t('With {who}', { who: t(scene.character) })}</span>
              <span className="roleplay-card__goal">{t(scene.goal)}</span>
            </button>
          ))}
        </div>
      </details>

      {savedWords.length > 0 && (
        <details className="home-fold saved-words">
          <summary>
            <span className="coach-home__label">{t('My words')}</span>
            <span className="home-fold__count">{tn('{count} word saved', '{count} words saved', savedWords.length, { count: savedWords.length })}</span>
          </summary>
          <ul className="word-list">
            {savedWords.slice(0, WORDS_SHOWN).map((item) => (
              <li key={item.word} className="word-list__item">
                <span className="word-list__word">{item.word}</span>
                {item.meaning && <span className="word-list__meaning">{item.meaning}</span>}
                <span className="word-list__example">{item.example}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn--ghost btn--sm saved-words__quiz" onClick={() => onStarter(t('Quiz me on the words I saved, one at a time.'))} disabled={busy}>
            {t('Quiz me on my words')}
          </button>
        </details>
      )}

      {recentChats.length > 0 && (
        <div className="coach-home__recent">
          <ul className="recent-list">
            {recentChats.map((chat) => (
              <li key={chat.id}>
                <button type="button" className="recent-list__item" onClick={() => onOpenChat(chat.id)} disabled={busy}>
                  <span className="recent-list__title">{chat.title || t('Untitled chat')}</span>
                  <span className="recent-list__mode">{t(coachMode(chat.mode).title)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
