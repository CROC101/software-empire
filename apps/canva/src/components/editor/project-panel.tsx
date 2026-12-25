import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Folder as FolderIcon, Plus, Star } from 'lucide-react';
import { useDeferredValue, useId, useState, type ReactNode } from 'react';
import { Button, Dialog, ErrorState, Spinner, errorMessage, inputClass, useToast } from '@/components/base/primitives';
import { api, qs } from '@/lib/backend/api';
import { designTypeLabel } from '@/lib/design-types';
import { notifyUndo } from '@/lib/editor/action-toast';
import { createImage } from '@/lib/editor/factory';
import { fitTemplate } from '@/lib/editor/fit-template';
import { applyTemplate } from '@/lib/editor/page-actions';
import { useEditor } from '@/lib/editor/store';
import { normalizeDocument } from '@/lib/editor/types';
import type { Asset, Design, DesignSummary, Folder, TemplateSummary } from '@/lib/types';
import { UnderlineTabs } from './controls';
import { BackHeader, PanelFrame, PanelSearch, SectionHeading, SheetGrid } from './panel-parts';

/// แผง "โปรเจกต์" ในหน้าแก้ไข
///
/// กดดีไซน์ = ต่อหน้าของงานนั้นท้ายงานนี้ · กดรูป = ใส่รูปลงหน้า

type Tab = 'all' | 'designs' | 'folders' | 'images';
type View = { kind: 'tabs' } | { kind: 'folder'; folder: Folder } | { kind: 'starred' };

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'designs', label: 'ดีไซน์' },
  { key: 'folders', label: 'โฟลเดอร์' },
  { key: 'images', label: 'รูปภาพ' },
];

const typeNote = (design: DesignSummary) => designTypeLabel(design.designType).replace(/\s*\(.*\)$/, '');

export function ProjectsPanel({ initialView }: { initialView?: 'starred' }) {
  const [tab, setTab] = useState<Tab>('all');
  const [view, setView] = useState<View>({ kind: 'tabs' });
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const searchId = useId();
  const term = useDeferredValue(q.trim());
  const back = () => setView({ kind: 'tabs' });

  // ลิ้นชัก "ติดดาวแล้ว" มีหัวของตัวเองจากกรอบแผง
  if (initialView === 'starred') {
    return (
      <PanelFrame>
        <Starred />
      </PanelFrame>
    );
  }

  if (view.kind !== 'tabs') {
    return (
      <PanelFrame header={<BackHeader title={view.kind === 'folder' ? view.folder.name : 'ติดดาวแล้ว'} onBack={back} />}>
        {view.kind === 'folder' ? <DesignGrid folderId={view.folder.id} q="" emptyText="โฟลเดอร์นี้ยังไม่มีดีไซน์" /> : <Starred />}
      </PanelFrame>
    );
  }

  const emptyDesigns = term ? 'ไม่พบดีไซน์ที่ค้นหา' : 'ยังไม่มีดีไซน์อื่น';
  const folders = (
    <FolderList q={term} onOpen={(folder) => setView({ kind: 'folder', folder })} onStarred={() => setView({ kind: 'starred' })} onCreate={() => setCreating(true)} />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 pt-3 pb-1">
        <PanelSearch id={searchId} label="ค้นหาคอนเทนต์ของคุณ" value={q} onChange={setQ} />
      </div>
      <UnderlineTabs label="ชนิดคอนเทนต์" value={tab} onChange={setTab} tabs={TABS} />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-6">
        {tab === 'all' && (
          <div className="flex flex-col gap-7">
            <section>
              <SectionHeading onSeeAll={() => setTab('designs')}>ดีไซน์</SectionHeading>
              <DesignGrid q={term} limit={4} emptyText={emptyDesigns} />
            </section>
            <section>
              <SectionHeading>โฟลเดอร์</SectionHeading>
              {folders}
            </section>
            <section>
              <SectionHeading onSeeAll={() => setTab('images')}>รูปภาพ</SectionHeading>
              <ImageGrid q={term} limit={6} />
            </section>
          </div>
        )}
        {tab === 'designs' && <DesignGrid q={term} emptyText={emptyDesigns} />}
        {tab === 'folders' && folders}
        {tab === 'images' && <ImageGrid q={term} />}
      </div>

      {creating && <CreateFolderDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

/// ดีไซน์ของฉัน ไม่รวมงานที่เปิดอยู่ กดแล้วต่อหน้าของงานนั้นท้ายงานนี้
function DesignGrid({ q, folderId, limit = 30, emptyText }: { q: string; folderId?: string; limit?: number; emptyText: string }) {
  const designId = useEditor((s) => s.designId);
  const toast = useToast();
  const designs = useQuery({
    queryKey: ['designs', 'editor-projects', q, folderId ?? '', limit],
    queryFn: () => api.list<DesignSummary>(`/designs${qs({ q: q || undefined, folderId, scope: 'mine', sort: 'updated', limit: limit + 1 })}`),
    placeholderData: (previous) => previous,
  });

  const insert = async (design: DesignSummary) => {
    try {
      const full = await api.get<Design>(`/designs/${design.id}`);
      const state = useEditor.getState();
      const doc = fitTemplate(normalizeDocument(full.document), { width: full.width, height: full.height }, { width: state.width, height: state.height });

      state.appendPages(doc.pages);
      notifyUndo(`เพิ่ม ${doc.pages.length} หน้าจาก “${design.title}” แล้ว`);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  if (designs.isLoading) return <Spinner />;
  if (designs.isError) return <ErrorState message={errorMessage(designs.error)} onRetry={() => void designs.refetch()} />;

  const items = designs.data!.items.filter((d) => d.id !== designId).slice(0, limit);

  if (items.length === 0) return <p className="py-2 text-cv-caption text-muted">{emptyText}</p>;

  return <SheetGrid items={items} label={(d) => `ต่อหน้าของ ${d.title} ท้ายงานนี้`} note={typeNote} onPick={(d) => void insert(d)} />;
}

function Row({ icon, label, note, onClick }: { icon: ReactNode; label: string; note?: string; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-2 text-left text-cv-caption text-ink hover:bg-surface-muted">
        {icon}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {note && <span className="shrink-0 text-cv-micro text-muted tabular-nums">{note}</span>}
      </button>
    </li>
  );
}

function FolderList({ q, onOpen, onStarred, onCreate }: { q: string; onOpen: (folder: Folder) => void; onStarred: () => void; onCreate: () => void }) {
  const folders = useQuery({ queryKey: ['folders'], queryFn: () => api.list<Folder>('/folders?limit=100') });
  const term = q.toLowerCase();
  const items = (folders.data?.items ?? []).filter((f) => !term || f.name.toLowerCase().includes(term));

  return (
    <ul className="-mx-2 flex flex-col">
      <Row icon={<Star aria-hidden className="size-4.5" strokeWidth={1.5} />} label="ติดดาวแล้ว" onClick={onStarred} />
      {folders.isLoading && <li><Spinner /></li>}
      {folders.isError && (
        <li>
          <ErrorState message={errorMessage(folders.error)} onRetry={() => void folders.refetch()} />
        </li>
      )}
      {items.map((folder) => (
        <Row
          key={folder.id}
          icon={<FolderIcon aria-hidden className="size-4.5" strokeWidth={1.5} />}
          label={folder.name}
          note={`${folder.designCount} ดีไซน์`}
          onClick={() => onOpen(folder)}
        />
      ))}
      <Row icon={<Plus aria-hidden className="size-4.5" strokeWidth={1.5} />} label="สร้างโฟลเดอร์" onClick={onCreate} />
    </ul>
  );
}

/// รูปที่อัปโหลดไว้ กดแล้วใส่ลงหน้าปัจจุบัน
export function ImageGrid({ q, limit = 60 }: { q: string; limit?: number }) {
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const toast = useToast();
  const assets = useQuery({
    queryKey: ['assets', 'editor', q, limit],
    queryFn: () => api.list<Asset>(`/assets${qs({ q: q || undefined, kind: 'image', limit })}`),
  });

  const insert = (asset: Asset) => {
    const img = new Image();

    img.onload = () =>
      useEditor.getState().addElements([
        createImage(
          { width, height },
          { src: asset.contentUrl, assetId: asset.id, naturalWidth: img.naturalWidth || 400, naturalHeight: img.naturalHeight || 400, name: asset.fileName },
        ),
      ]);
    img.onerror = () => toast('เปิดรูปนี้ไม่ได้', 'error');
    img.src = asset.contentUrl;
  };

  if (assets.isLoading) return <Spinner />;
  if (assets.isError) return <ErrorState message={errorMessage(assets.error)} onRetry={() => void assets.refetch()} />;
  if (assets.data!.items.length === 0) return <p className="py-2 text-cv-caption text-muted">{q ? 'ไม่พบรูปที่ค้นหา' : 'ยังไม่มีรูปที่อัปโหลด'}</p>;

  return (
    <ul className="columns-2 gap-2">
      {assets.data!.items.map((asset) => (
        <li key={asset.id} className="mb-2 break-inside-avoid">
          <button
            type="button"
            onClick={() => insert(asset)}
            aria-label={`ใส่รูป ${asset.fileName}`}
            className="cv-checker block w-full overflow-hidden rounded-lg border border-line hover:shadow-cv-md"
          >
            <img src={asset.contentUrl} alt="" className="block w-full" loading="lazy" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/// งานและเทมเพลตที่ติดดาวไว้ · กดงาน = เปิดงานนั้น กดเทมเพลต = วางแทนงานนี้
function Starred() {
  const toast = useToast();
  const templates = useQuery({
    queryKey: ['templates', 'starred-editor'],
    queryFn: () => api.list<TemplateSummary>(`/templates${qs({ starred: true, limit: 60 })}`),
  });
  const designs = useQuery({
    queryKey: ['designs', 'starred-editor'],
    queryFn: () => api.list<DesignSummary>(`/designs${qs({ starred: true, limit: 60 })}`),
  });

  if (templates.isLoading || designs.isLoading) return <Spinner />;
  if (templates.isError) return <ErrorState message={errorMessage(templates.error)} onRetry={() => void templates.refetch()} />;

  const starredDesigns = designs.data?.items ?? [];
  const starredTemplates = templates.data!.items;

  if (starredDesigns.length + starredTemplates.length === 0) {
    return (
      <div className="flex flex-col items-center px-4 pt-10 text-center">
        <Star aria-hidden className="size-6 text-muted" strokeWidth={1.25} />
        <p className="mt-3 text-cv-caption text-body">ยังไม่ได้ติดดาวอะไรไว้ กดดาวที่งานหรือเทมเพลตในหน้าหลัก แล้วหยิบมาใช้ต่อได้จากตรงนี้</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      {starredDesigns.length > 0 && (
        <section>
          <SectionHeading>ดีไซน์ที่ติดดาว</SectionHeading>
          <SheetGrid items={starredDesigns} label={(d) => `เปิด ${d.title}`} note={typeNote} href={(d) => `/design/${d.id}`} />
        </section>
      )}
      {starredTemplates.length > 0 && (
        <section>
          <SectionHeading>เทมเพลตที่ติดดาว</SectionHeading>
          <SheetGrid items={starredTemplates} label={(t) => `ใช้เทมเพลต ${t.title}`} onPick={(t) => void applyTemplate(t.id).catch((error: unknown) => toast(errorMessage(error), 'error'))} />
        </section>
      )}
    </div>
  );
}

function CreateFolderDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('โฟลเดอร์ที่ไม่มีชื่อ');
  const nameId = useId();
  const toast = useToast();
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: () => api.post<Folder>('/folders', { name: name.trim().slice(0, 80) }),
    onSuccess: (folder) => {
      void queryClient.invalidateQueries({ queryKey: ['folders'] });
      toast(`สร้างโฟลเดอร์ “${folder.name}” แล้ว`);
      onClose();
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  return (
    <Dialog open onClose={onClose} title="สร้างโฟลเดอร์" bare>
      <form
        className="flex flex-col gap-5 p-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) create.mutate();
        }}
      >
        <h2 className="text-cv-h3 font-semibold text-ink">สร้างโฟลเดอร์</h2>
        <div className="flex flex-col gap-2">
          <label htmlFor={nameId} className="text-cv-body font-semibold text-ink">
            ชื่อ
          </label>
          <input id={nameId} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} className={inputClass} />
        </div>
        <Button type="submit" variant="primary" loading={create.isPending} disabled={!name.trim()}>
          สร้างโฟลเดอร์
        </Button>
      </form>
    </Dialog>
  );
}
