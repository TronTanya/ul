import { ALINA_ID, NELLI_ID } from '../data/family'

/** Сессионный выбор участников квеста — переживает уход на «Карту». */
type QuestVisitSelection = {
  selectedIds: ReadonlySet<string>
}

const REQUIRED_IDS = [ALINA_ID, NELLI_ID] as const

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

export function areRequiredQuestMembers(
  ids: readonly string[],
): boolean {
  const set = new Set(ids)
  return REQUIRED_IDS.every((id) => set.has(id))
}

export function bothQuestMembersSelected(
  selected: ReadonlySet<string> = selection.selectedIds,
): boolean {
  return REQUIRED_IDS.every((id) => selected.has(id))
}

export function getRequiredQuestMemberIds(): readonly string[] {
  return REQUIRED_IDS
}

export function subscribeQuestVisitSelection(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
