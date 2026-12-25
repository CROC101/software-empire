
import { useQuery } from '@tanstack/react-query';
import { Wallpaper } from 'lucide-react';
import { Link } from '@/lib/router';
import { useEffect, useState } from 'react';
import { ErrorState, errorMessage } from '@/components/base/primitives';
import { api, ApiError } from '@/lib/backend/api';
import { canEditDoc, useEditor } from '@/lib/editor/store';
import { notifyAction } from '@/lib/editor/action-toast';
import { useEditorUi } from '@/lib/editor/ui-store';
import { normalizeDocument } from '@/lib/editor/types';
import type { Design } from '@/lib/types';
import { PublishTemplateDialog } from './dialogs';
import { CommentPins, CommentsPanel } from './comments';
import { EditorDialogs } from './editor-dialogs';
import { Rulers } from './rulers';
import { TopBar } from './top-bar';
import { VersionHistory } from './versions';
import { PANEL_LABELS, PanelContent, RAIL, StarredIcon, type PanelKey, type RailKey } from './panels';
import { ContextMenu } from './context-menu';
import { ContextToolbar } from './context-toolbar';
import { SelectionToolbar } from './selection-toolbar';
import { Stage } from './stage';
import { ToolsPalette } from './tools-palette';
import { BottomBar, PagesGrid } from './page-strip';
import { Presenter, presentFromCurrent } from './presenter';
import { TimerWidget, stopTimerAudio } from './timer';
import { LogoMark } from '@/components/desk/tools';
import { landed } from '@/lib/handoff';
import { useIsMobile } from '@/lib/use-media';
import { partingSave, useAutosave } from './use-autosave';
import { usePasteAndDropImport } from './file-import';
import { ImportHintBar } from './image-sources-panel';
import { useShortcuts } from './use-shortcuts';
import { ActionToasts, ShortcutSheet } from './action-toasts';
import { PanelHeader } from './controls';
import { EditorSkeleton } from './editor-skeleton';
import { ToolsHub, VisionFilters } from './tools-hub';
import { SavedBanner, useLivePresence } from './presence-ui';
import { SourcesLayer } from './sources-window';

export function EditorScreen({ id }: { id: string }) {
  // โหลดงานเข้า store ตอนได้ข้อมูล (ครั้งเดียวต่อการเปิดหน้า) — ไม่ refetch ระหว่างแก้
  // เพราะข้อมูลจากเซิร์ฟเวอร์จะทับสิ่งที่ผู้ใช้เพิ่งแก้แต่ยังไม่ได้บันทึก
  const query = useQuery({
    queryKey: ['design', id],
    queryFn: async () => {
      await partingSave();

      const d = await api.get<Design>(`/designs/${id}`);

      useEditor.getState().load(
        { designId: d.id, title: d.title, designType: d.designType, width: d.width, height: d.height, access: d.access, linkAccess: d.linkAccess },
        normalizeDocument(d.document),
      );

      // เส้นไกด์เป็นของงานที่เพิ่งปิดไป
      useEditorUi.setState({ guideLines: [] });

      // ลิงก์ "คัดลอกลิงก์ของหน้านี้" (?page=3) เปิดที่หน้านั้น
      const wanted = Number(new URLSearchParams(window.location.search).get('page'));
      const pages = useEditor.getState().doc.pages.length;

      if (Number.isInteger(wanted) && wanted >= 1 && wanted <= pages) useEditor.getState().setPageIndex(wanted - 1);

      return d;
    },
    staleTime: Infinity,
    gcTime: 0,
  });

  // แผ่นที่หยิบมาต้องวางลงก่อน แล้วค่อยสลับโครงร่างเป็นผืนผ้าใบจริง
  const [down, setDown] = useState(false);

  useEffect(() => {
    let here = true;

    void landed().then(() => here && setDown(true));

    return () => {
      here = false;
    };
  }, []);

  if (query.isLoading || !down) return <EditorSkeleton />;

  if (query.isError) {
    const missing = query.error instanceof ApiError && (query.error.status === 404 || query.error.status === 400);

    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <div className="w-full max-w-md">
          <ErrorState
            message={missing ? 'ไม่พบงานนี้ อาจถูกลบถาวรไปแล้ว หรือเป็นงานของบัญชีอื่น' : errorMessage(query.error)}
            onRetry={missing ? undefined : () => void query.refetch()}
          />
          <Link href="/" className="mt-4 inline-flex min-h-tap w-full items-center justify-center text-cv-body font-medium text-primary hover:underline">
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    );
  }

  return <EditorLayout needsThumbnail={!query.data?.thumbnail} />;
}

function EditorLayout({ needsThumbnail }: { needsThumbnail: boolean }) {
  const panel = useEditorUi((s) => s.panel);
  const toolsOpen = useEditorUi((s) => s.toolsOpen);
  const colorTarget = useEditorUi((s) => s.colorTarget);

  // จอเล็กเริ่มโดยพับแผงไว้ ให้เห็นผืนผ้าใบเต็มที่ · จอใหญ่เปิดแผงเทมเพลตแบบ Canva
  useEffect(() => {
    useEditorUi.getState().setPanel(window.matchMedia('(max-width: 767px)').matches ? null : 'templates');

    return () => {
      useEditorUi.getState().setPanel(null);
      stopTimerAudio();
    };
  }, []);

  // Ctrl+Alt+P = พรีเซนต์เต็มจอ
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.altKey && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        presentFromCurrent();
        notifyAction('พรีเซนต์จากหน้านี้', 'Mod+Alt+P');
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pagesView = useEditorUi((s) => s.pagesView);

  // เปิดแผงอื่น = ปิดแถบเครื่องมือและเลิกโหมดวาด แสดงทีละอย่าง
  const setPanel = (next: PanelKey | null) => {
    useEditorUi.getState().setPanel(next);
    useEditor.getState().setTool({ mode: 'select' });
  };
  const openTools = () => useEditorUi.getState().setToolsOpen(true);
  const closeTools = () => {
    useEditorUi.getState().setToolsOpen(false);
    useEditor.getState().setTool({ mode: 'select' });
  };
  const isOpen = (key: DrawerKey) =>
    key === 'tools' ? toolsOpen || panel === 'signature' : panel === key || (key === 'background' && panel === 'color' && colorTarget === 'background');
  const onDrawer = (key: DrawerKey) => {
    if (key !== 'tools') setPanel(isOpen(key) ? null : key);
    else if (toolsOpen) closeTools();
    else openTools();
  };
  const mobile = useIsMobile();
  const [publishing, setPublishing] = useState(false);
  const readOnly = useEditor((s) => !canEditDoc(s));
  const rulers = useEditorUi((s) => s.rulers) && !readOnly && pagesView !== 'grid';
  const { status, retry } = useAutosave(needsThumbnail && !readOnly);

  useShortcuts();
  useLivePresence();
  usePasteAndDropImport();

  const shown = panel && (!readOnly || panel === 'notes') ? panel : null;
  const drawer = shown && (
    <section
      key={shown}
      aria-label={PANEL_LABELS[shown]}
      className="cv-panel-in relative z-10 flex h-sheet shrink-0 flex-col border-line bg-surface max-md:border-t max-md:[--from:0_16px] md:h-auto md:w-(--ed-panel) md:border-r"
    >
      {NEEDS_HEADER.includes(shown) && <PanelHeader title={PANEL_LABELS[shown]} onClose={() => setPanel(null)} />}
      <PanelContent panel={shown} onNavigate={setPanel} onBackToTools={openTools} onClose={() => setPanel(null)} />
    </section>
  );

  return (
    <div className="cv-editor flex h-dvh overflow-hidden bg-stage">
      {!readOnly && !mobile && <Drawers isOpen={isOpen} onPick={onDrawer} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar status={status} onRetry={retry} onPublish={() => setPublishing(true)} railed={!readOnly} />
        {!readOnly && <ContextToolbar />}
        <div className="relative flex min-h-0 flex-1">
          {!mobile && drawer}
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="cv-bench" data-rulers={rulers} style={mobile ? ({ '--ed-ruler': '20px' } as React.CSSProperties) : undefined}>
              <div className="cv-bench-top">
                <Stage />
                <CommentPins />
                {!readOnly && <SelectionToolbar />}
                {!readOnly && toolsOpen && <ToolsPalette onClose={closeTools} onSignature={() => setPanel('signature')} />}
                <TimerWidget />
                {!readOnly && <ImportHintBar />}
                {pagesView === 'grid' && <PagesGrid />}
              </div>
              {pagesView !== 'grid' && <Rulers on={rulers} />}
            </div>
            {/* มือถือเปิดแผงอยู่ = พับแถบล่าง ให้เห็นหน้ากระดาษเหนือแผง */}
            {!(mobile && drawer) && <BottomBar readOnly={readOnly} onPresent={() => presentFromCurrent()} />}
          </div>
          <CommentsPanel />
        </div>
        {mobile && drawer}
        {mobile && !readOnly && <Drawers phone isOpen={isOpen} onPick={onDrawer} />}
      </div>

      {publishing && <PublishTemplateDialog open onClose={() => setPublishing(false)} />}
      <EditorDialogs />
      <VersionHistory />
      <ShortcutSheet />
      <ToolsHub />
      <SavedBanner />
      <VisionFilters />
      <ActionToasts />
      <ContextMenu />
      <SourcesLayer />
      <Presenter />
    </div>
  );
}

type DrawerKey = RailKey | 'starred' | 'background';

/// แผงที่ไม่มีหัวของตัวเอง
const NEEDS_HEADER: PanelKey[] = ['templates', 'elements', 'text', 'uploads', 'projects', 'starred', 'layers'];

/// ลิ้นชักของหน้าแก้ไข: จอใหญ่ตั้งริมซ้าย มือถือเป็นแถบล่าง ลิ้นชักที่เปิดอยู่เป็นป้ายกระดาษที่ติดกับแผงของมัน
function Drawers({ isOpen, onPick, phone = false }: { isOpen: (key: DrawerKey) => boolean; onPick: (key: DrawerKey) => void; phone?: boolean }) {
  const tab = (key: DrawerKey, label: string, Icon: (typeof RAIL)[number]['icon']) => (
    <button key={key} type="button" aria-pressed={isOpen(key)} onClick={() => onPick(key)} className="cv-tab">
      <Icon aria-hidden className="size-4.5" strokeWidth={1.5} />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
  const drawers = RAIL.map((item) => tab(item.key, item.label, item.icon));

  if (phone) {
    return (
      <nav aria-label="แผงเครื่องมือ" className="relative z-20 shrink-0 overflow-clip bg-mat pb-safe">
        <div className="flex">{drawers}</div>
      </nav>
    );
  }

  return (
    <nav aria-label="แผงเครื่องมือ" className="flex w-(--ed-rail) shrink-0 flex-col overflow-x-hidden overflow-y-auto bg-mat pb-2">
      <Link href="/" aria-label="กลับหน้าแรก" title="กลับหน้าแรก" className="grid h-(--ed-top) shrink-0 place-items-center text-mat-ink transition-opacity hover:opacity-75">
        <LogoMark className="size-7" />
      </Link>
      {drawers}
      <span aria-hidden className="min-h-3 flex-1" />
      {tab('background', 'แบ็กกราวด์', Wallpaper)}
      {tab('starred', 'ติดดาวแล้ว', StarredIcon)}
    </nav>
  );
}
