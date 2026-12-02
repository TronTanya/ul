import {
  QUEST_ADULT_ID,
  QUEST_CANDIDATE_MEMBERS,
  QUEST_CHILD_IDS,
  getParticipantById,
} from '../data/family'

/** Сессионный выбор участников квеста — переживает уход на «Карту». */
type QuestVisitSelection = {
  selectedIds: ReadonlySet<string>
}

let selection: QuestVisitSelection = {
  selectedIds: new Set(),
}

const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function getQuestVisitSelection(): ReadonlySet<string> {
  return selection.selectedIds
}

export function isQuestMemberSelected(id: string): boolean {
  return selection.selectedIds.has(id)
}

export function toggleQuestMember(id: string): void {
  const next = new Set(selection.selectedIds)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selection = { selectedIds: next }
  emit()
}

export function setQuestMemberSelected(id: string, selected: boolean): void {
  const next = new Set(selection.selectedIds)
  if (selected) next.add(id)
  else next.delete(id)
  selection = { selectedIds: next }
  emit()
}

export function setQuestMembers(ids: readonly string[]): void {
  selection = { selectedIds: new Set(ids) }
  emit()
}

/**
 * Правило квеста: взрослый и хотя бы один ребёнок.
 * Посторонние ID не допускаются.
 */
export function areRequiredQuestMembers(
  ids: readonly string[],
): boolean {
  const set = new Set(ids)
  if (![...set].every((id) => QUEST_CANDIDATE_MEMBERS.includes(id))) return false
  return set.has(QUEST_ADULT_ID) && QUEST_CHILD_IDS.some((id) => set.has(id))
}

export type QuestSelectionStatus = 'empty' | 'need-adult' | 'need-child' | 'ready'

export function getQuestSelectionStatus(
  selected: ReadonlySet<string> = selection.selectedIds,
): QuestSelectionStatus {
  const hasAdult = selected.has(QUEST_ADULT_ID)
  const hasChild = QUEST_CHILD_IDS.some((id) => selected.has(id))
  if (hasAdult && hasChild) return 'ready'
  if (!hasAdult && !hasChild) return 'empty'
  return hasAdult ? 'need-child' : 'need-adult'
}

/** Можно отмечать визит: выбран взрослый и хотя бы один ребёнок. */
export function questMembersReady(
  selected: ReadonlySet<string> = selection.selectedIds,
): boolean {
  return getQuestSelectionStatus(selected) === 'ready'
}

/** Выбранные участники в порядке списка на экране. */
export function getSelectedQuestMemberIds(
  selected: ReadonlySet<string> = selection.selectedIds,
): string[] {
  return QUEST_CANDIDATE_MEMBERS.filter((id) => selected.has(id))
}

/** «Алина», «Алина и Нелли», «Алина, Нелли и Мира». */
export function formatQuestMemberNames(ids: readonly string[]): string {
  const names = ids
    .map((id) => getParticipantById(id)?.name)
    .filter((name): name is string => Boolean(name))
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} и ${names[names.length - 1]}`
}

export function subscribeQuestVisitSelection(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
