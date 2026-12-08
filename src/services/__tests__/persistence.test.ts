import { describe, expect, it } from 'vitest';
import { createDemoWorkspace } from '../../services/demo/demo-data';
import { exportSemesterSummaryToCsv, exportWorkspaceToJson, importWorkspaceFromJson } from '../export-import/serializer';
import { calculateSgpa } from '../../engine/sgpa';
import { createDefaultWorkspace, loadWorkspace, saveWorkspace, WORKSPACE_STORAGE_KEY } from '../persistence/storage';

describe('persistence and export/import service', () => {
  it('creates a clean default workspace with no pre-filled marks or demo mode', () => {
    const ws = createDefaultWorkspace();
    expect(ws.isDemoMode).toBe(false);
    expect(Object.keys(ws.courseAssessments)).toHaveLength(0);
    expect(ws.savedScenarios).toHaveLength(0);
  });

  it('handles malformed JSON in storage gracefully while preserving raw backup', () => {
    const memoryStorage = new Map<string, string>();
    memoryStorage.set(WORKSPACE_STORAGE_KEY, '{not-valid-json');
    const mockStorage = {
      getItem: (k: string) => memoryStorage.get(k) ?? null,
      setItem: (k: string, v: string) => void memoryStorage.set(k, v),
      removeItem: (k: string) => void memoryStorage.delete(k),
      clear: () => void memoryStorage.clear(),
      length: memoryStorage.size,
      key: () => null,
    } as Storage;

    const loaded = loadWorkspace(mockStorage);
    expect(loaded.warning).toMatch(/could not be parsed/i);
    expect(loaded.corruptedRawBackup).toBe('{not-valid-json');
    expect(loaded.workspace.isDemoMode).toBe(false);
  });

  it('handles unavailable storage safely', () => {
    const loaded = loadWorkspace(null);
    expect(loaded.storageAvailable).toBe(false);
    expect(loaded.warning).toMatch(/unavailable/i);

    const saved = saveWorkspace(createDefaultWorkspace(), null);
    expect(saved.ok).toBe(false);
  });

  it('roundtrips workspace export and import via Zod validation and rejects oversized/invalid imports', () => {
    const demo = createDemoWorkspace();
    const json = exportWorkspaceToJson(demo);
    const imported = importWorkspaceFromJson(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.workspace.isDemoMode).toBe(false);
      expect(Object.keys(imported.workspace.courseAssessments)).toHaveLength(7);
    }

    expect(importWorkspaceFromJson('invalid json').ok).toBe(false);
    expect(importWorkspaceFromJson(JSON.stringify({ hello: 'world' })).ok).toBe(false);
    expect(importWorkspaceFromJson('x'.repeat(1_600_000)).ok).toBe(false);
  });

  it('exports CSV safely without formula injection', () => {
    const sgpa = calculateSgpa([
      { recordId: '1', courseCode: '=CMD', title: 'Test, Course', credits: 4, creditType: 'graded', status: 'completed', gradePoint: 9, source: 'manual' },
    ]);
    const csv = exportSemesterSummaryToCsv('Sem 1', sgpa);
    expect(csv).toContain("'=CMD");
    expect(csv).toContain('"Test, Course"');
  });
});
