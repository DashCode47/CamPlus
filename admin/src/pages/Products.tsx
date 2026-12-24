import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, unwrap, logAction } from '../lib/supabase';
import { fetchProfiles, type MiniProfile } from '../lib/profiles';
import { PRODUCT_CATEGORIES, formatDate, money } from '../lib/format';
import {
  Badge,
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  Spinner,
  Table,
  Tabs,
  Td,
  Thumb,
  useAction,
  useConfirm,
  useLoader,
} from '../components/ui';

type Product = {
  id: string;
  title: string;
  description: string;
  price: number | null;
  category: string;
  imageUrl: string | null;
  imageUrls: string[] | null;
  authorId: string;
  contact: string | null;
  isActive: boolean;
  sold_at: string | null;
  expires_at: string;
  isFeatured: boolean;
  featuredUntil: string | null;
  created_at: string;
};

type View = 'ACTIVE' | 'FEATURED' | 'RETIRED';

const featuredNow = (p: Product) => p.isFeatured && (!p.featuredUntil || new Date(p.featuredUntil).getTime() > Date.now());

async function load() {
  const products = unwrap(
    await supabase.from('products').select('*').order('created_at', { ascending: false }).limit(1000),
  ) as Product[];
  const authors = await fetchProfiles(products.map((p) => p.authorId));
  return { products, authors };
}

/** What students see: not taken down, sold or expired. */
const listed = (p: { isActive: boolean; sold_at: string | null; expires_at: string }) =>
  p.isActive && !p.sold_at && new Date(p.expires_at) > new Date();

export default function Products() {
  const data = useLoader(load);
  const [view, setView] = useState<View>('ACTIVE');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [featuring, setFeaturing] = useState<Product | null>(null);
  const [preview, setPreview] = useState<Product | null>(null);
  const { run } = useAction();
  const confirm = useConfirm();

  const all = data.data?.products ?? [];
  const authors: Record<string, MiniProfile> = data.data?.authors ?? {};

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((p) => {
      if (view === 'ACTIVE' && !listed(p)) return false;
      if (view === 'RETIRED' && p.isActive) return false;
      if (view === 'FEATURED' && !(p.isActive && featuredNow(p))) return false;
      if (category && p.category !== category) return false;
      if (q && !p.title.toLowerCase().includes(q) && !authors[p.authorId]?.full_name?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, authors, view, category, search]);

  const patch = async (p: Product, change: Partial<Product>, action: string, ok: string) => {
    if (
      await run(async () => {
        unwrap(await supabase.from('products').update(change).eq('id', p.id));
        await logAction(action, 'PRODUCT', p.id, { title: p.title, ...change });
      }, ok)
    )
      data.reload();
  };

  const remove = async (p: Product) => {
    if (!(await confirm({ title: 'Borrar producto', body: `${p.title}. Si solo no debe verse, usa Retirar.`, confirmText: 'Borrar', danger: true }))) return;
    if (
      await run(async () => {
        unwrap(await supabase.from('products').delete().eq('id', p.id));
        await logAction('DELETE', 'PRODUCT', p.id, { title: p.title });
      }, 'Producto borrado.')
    )
      data.reload();
  };

  return (
    <>
      <PageHeader
        title="Marketplace"
        subtitle="Productos, arriendos y servicios que publican los estudiantes."
        actions={
          <>
            <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoría">
              <option value="">Todas las categorías</option>
              {Object.entries(PRODUCT_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <SearchInput value={search} onChange={setSearch} placeholder="Producto o vendedor" />
          </>
        }
      />
      <div className="mb-4">
        <Tabs
          value={view}
          onChange={setView}
          options={[
            { value: 'ACTIVE', label: 'En venta', count: data.data ? all.filter(listed).length : null },
            { value: 'FEATURED', label: 'Destacados', count: data.data ? all.filter((p) => p.isActive && featuredNow(p)).length : null },
            { value: 'RETIRED', label: 'Retirados', count: data.data ? all.filter((p) => !p.isActive).length : null },
          ]}
        />
      </div>
      <Card>
        {data.error ? (
          <div className="p-4"><ErrorBox error={data.error} onRetry={data.reload} /></div>
        ) : !data.data ? (
          <div className="px-4"><Spinner /></div>
        ) : rows.length === 0 ? (
          <Empty>No hay productos aquí.</Empty>
        ) : (
          <Table head={['Producto', 'Precio', 'Vendedor', 'Publicado', '']}>
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-stone-50">
                <Td>
                  <div className="flex items-center gap-3">
                    <Thumb src={p.imageUrls?.[0] ?? p.imageUrl} />
                    <div>
                      <button className="flex items-center gap-2 text-left font-medium hover:underline" onClick={() => setPreview(p)}>
                        {p.title} {featuredNow(p) && <Badge tone="gold">Destacado</Badge>}
                        {p.sold_at ? <> <Badge>Vendido</Badge></> : new Date(p.expires_at) <= new Date() ? <> <Badge>Vencido</Badge></> : null}
                      </button>
                      <div className="text-xs text-stone-500">{PRODUCT_CATEGORIES[p.category] ?? p.category}</div>
                    </div>
                  </div>
                </Td>
                <Td className="whitespace-nowrap">{money(p.price)}</Td>
                <Td>
                  <Link to={`/usuarios/${p.authorId}`} className="text-stone-700 hover:underline">
                    {authors[p.authorId]?.full_name || 'Ver usuario'}
                  </Link>
                </Td>
                <Td className="whitespace-nowrap text-stone-600">{formatDate(p.created_at, false)}</Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    {p.isActive && (featuredNow(p) ? (
                      <Button size="sm" variant="ghost" onClick={() => patch(p, { isFeatured: false, featuredUntil: null }, 'UNFEATURE', 'Ya no está destacado.')}>
                        Quitar destacado
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => setFeaturing(p)}>Destacar</Button>
                    ))}
                    {p.isActive ? (
                      <Button size="sm" variant="ghost" onClick={() => patch(p, { isActive: false }, 'RETIRE', 'Producto retirado.')}>Retirar</Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => patch(p, { isActive: true }, 'RESTORE', 'Producto publicado otra vez.')}>Volver a publicar</Button>
                    )}
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(p)}>Borrar</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {featuring && (
        <FeatureDialog
          product={featuring}
          onClose={() => setFeaturing(null)}
          onSave={async (until) => {
            await patch(featuring, { isFeatured: true, featuredUntil: until }, 'FEATURE', 'Producto destacado.');
            setFeaturing(null);
          }}
        />
      )}

      <Modal open={!!preview} title={preview?.title ?? ''} onClose={() => setPreview(null)} wide>
        {preview && (
          <div className="space-y-3 text-sm">
            <div className="flex gap-2 overflow-x-auto">
              {(preview.imageUrls?.length ? preview.imageUrls : preview.imageUrl ? [preview.imageUrl] : []).map((u) => (
                <img key={u} src={u} alt="" className="h-40 rounded-lg object-cover" />
              ))}
            </div>
            <div className="font-semibold">{money(preview.price)}</div>
            <p className="whitespace-pre-line text-stone-700">{preview.description.replace(/\\n/g, '\n')}</p>
            {preview.contact && <div className="text-stone-500">Contacto: {preview.contact}</div>}
          </div>
        )}
      </Modal>
    </>
  );
}

function FeatureDialog({ product, onClose, onSave }: { product: Product; onClose: () => void; onSave: (until: string | null) => void }) {
  const [date, setDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  return (
    <Modal
      open
      title={`Destacar “${product.title}”`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="primary" onClick={() => onSave(date ? new Date(`${date}T23:59:59`).toISOString() : null)}>Destacar</Button>
        </>
      }
    >
      <Field label="Destacado hasta" hint="Vacío = sin vencimiento.">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
    </Modal>
  );
}
