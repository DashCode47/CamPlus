export interface EventDraft {
  title: string;
  description: string;
  location: string;
  start: Date | null;
  end: Date | null;
}

const HOUR = 3600_000;

/** Tomorrow at 18:00: only where the pickers start, never chosen for the student. */
export const suggestedStart = (now: Date): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 18);

export const suggestedEnd = (start: Date): Date => new Date(start.getTime() + 2 * HOUR);

/** Moving the start takes the end along, so the event keeps its length. */
export const moveStart = (draft: EventDraft, start: Date): EventDraft => ({
  ...draft,
  start,
  end: draft.end && draft.start ? new Date(draft.end.getTime() + start.getTime() - draft.start.getTime()) : draft.end,
});

export type EventProblems = Partial<Record<keyof EventDraft, string>>;

/** What stops the event from being sent, by field. `savedStart` is the one it had before editing. */
export const eventProblems = (draft: EventDraft, savedStart: Date | null, now: Date): EventProblems => {
  const problems: EventProblems = {};
  if (!draft.title.trim()) {problems.title = 'Ponle un nombre.';}
  if (!draft.start) {
    problems.start = 'Elige el día y la hora.';
  } else if (draft.start.getTime() !== savedStart?.getTime() && draft.start <= now) {
    // Editing an event that already started must still be possible.
    problems.start = 'Ese momento ya pasó. Elige uno futuro.';
  }
  if (draft.end && draft.start && draft.end <= draft.start) {problems.end = 'Tiene que terminar después de empezar.';}
  if (!draft.location.trim()) {problems.location = 'Escribe dónde será.';}
  if (!draft.description.trim()) {problems.description = 'Cuenta de qué se trata.';}
  return problems;
};
