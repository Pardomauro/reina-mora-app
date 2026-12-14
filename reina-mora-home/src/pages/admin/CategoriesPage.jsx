import { useState } from 'react'
import CategoryForm from '../../components/admin/CategoryForm'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DataTable from '../../components/admin/DataTable'
import ImageUpload from '../../components/admin/ImageUpload'
import Notice from '../../components/admin/Notice'
import PageHeader from '../../components/admin/PageHeader'
import StatusText from '../../components/admin/StatusText'
import ProductImage from '../../components/store/ProductImage'
import ErrorMessage from '../../components/ui/ErrorMessage'
import Modal from '../../components/ui/Modal'
import TextButton from '../../components/ui/TextButton'
import TextLink from '../../components/ui/TextLink'
import { useFetch } from '../../hooks/useFetch'
import { adminCategoriesService } from '../../services/adminCategoriesService'

export default function CategoriesPage() {
  const { data, loading, error, reload, setData } = useFetch(({ signal }) => adminCategoriesService.list({ signal }), [])
  const categories = data ?? []

  // dialog: null | { mode: 'create' } | { mode: 'edit', category, created? }
  const [dialog, setDialog] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)
  const [toggling, setToggling] = useState(false)
  const [toggleError, setToggleError] = useState(null)
  const [notice, setNotice] = useState(null)

  /** Reemplaza (o agrega) una categoría en la lista local conservando `_count`. */
  const upsert = (category) => {
    setData((list) => {
      const prev = list ?? []
      const exists = prev.some((item) => item.id === category.id)
      const merged = (item) => ({ ...item, ...category, _count: category._count ?? item._count })
      return exists ? prev.map((item) => (item.id === category.id ? merged(item) : item)) : [...prev, { _count: { productos: 0 }, ...category }]
    })
  }

  const openCreate = () => {
    setFormError(null)
    setDialog({ mode: 'create' })
  }

  const openEdit = (category) => {
    setFormError(null)
    setDialog({ mode: 'edit', category })
  }

  const closeDialog = () => {
    if (!saving) setDialog(null)
  }

  const handleSubmit = async (payload) => {
    setSaving(true)
    setFormError(null)
    try {
      if (dialog.mode === 'create') {
        const created = await adminCategoriesService.create(payload)
        upsert(created)
        // Pasamos a edición para que pueda cargar la imagen
        setDialog({ mode: 'edit', category: created, created: true })
      } else {
        if (Object.keys(payload).length > 0) {
          const updated = await adminCategoriesService.update(dialog.category.id, payload)
          upsert(updated)
          setNotice(`Se guardó "${updated.nombre}".`)
        }
        setDialog(null)
      }
    } catch (err) {
      setFormError(err)
    } finally {
      setSaving(false)
    }
  }

  const applyImageChange = (updated) => {
    upsert(updated)
    setDialog((prev) => (prev ? { ...prev, category: { ...prev.category, ...updated } } : prev))
  }

  const confirmToggle = async () => {
    setToggling(true)
    setToggleError(null)
    try {
      const target = toggleTarget
      const updated = target.activa
        ? await adminCategoriesService.deactivate(target.id)
        : await adminCategoriesService.update(target.id, { activa: true })
      upsert(updated)
      setNotice(target.activa ? `"${target.nombre}" se ocultó de la tienda.` : `"${target.nombre}" vuelve a estar visible.`)
      setToggleTarget(null)
    } catch (err) {
      setToggleError(err)
    } finally {
      setToggling(false)
    }
  }

  const columns = [
    {
      key: 'imagen',
      header: '',
      className: 'w-14',
      render: (category) => (
        <div className="w-10">
          <ProductImage src={category.imagenUrl} alt="" aspect="aspect-[4/5]" />
        </div>
      ),
    },
    {
      key: 'nombre',
      header: 'Nombre',
      render: (category) => (
        <div>
          <p>{category.nombre}</p>
          <p className="font-mono text-caption text-muted">/{category.slug}</p>
        </div>
      ),
    },
    {
      key: 'productos',
      header: 'Productos',
      align: 'right',
      render: (category) => (
        <TextLink to={`/admin/productos?categoriaId=${category.id}`}>{category._count?.productos ?? 0}</TextLink>
      ),
    },
    { key: 'estado', header: 'Estado', render: (category) => <StatusText active={category.activa} activeLabel="Activa" inactiveLabel="Inactiva" /> },
    {
      key: 'acciones',
      header: '',
      align: 'right',
      render: (category) => (
        <div className="flex justify-end gap-s18 text-small">
          <button type="button" className="link" onClick={() => openEdit(category)}>
            Editar
          </button>
          <button
            type="button"
            className="link text-muted"
            onClick={() => {
              setToggleError(null)
              setToggleTarget(category)
            }}
          >
            {category.activa ? 'Desactivar' : 'Reactivar'}
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Categorías"
        description="Agrupan los productos en la tienda. Una categoría inactiva se oculta junto con sus productos."
        actions={<TextButton onClick={openCreate}>Nueva categoría</TextButton>}
      />

      <Notice onClose={() => setNotice(null)} className="mb-s24">
        {notice}
      </Notice>

      {error ? (
        <ErrorMessage error={error} onRetry={reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={categories}
          loading={loading}
          minWidth={560}
          empty="Todavía no hay categorías. Creá la primera para empezar a cargar productos."
        />
      )}

      <Modal
        open={Boolean(dialog)}
        onClose={closeDialog}
        title={dialog?.mode === 'create' ? 'Nueva categoría' : 'Editar categoría'}
      >
        {dialog && (
          <div className="flex flex-col gap-s30">
            {dialog.created && (
              <Notice>Categoría creada. Si querés, agregale una imagen para mostrarla en el inicio.</Notice>
            )}
            {dialog.mode === 'edit' && (
              <ImageUpload
                imageUrl={dialog.category.imagenUrl}
                onUpload={async (file) => applyImageChange(await adminCategoriesService.uploadImage(dialog.category.id, file))}
                onRemove={async () => applyImageChange(await adminCategoriesService.removeImage(dialog.category.id))}
              />
            )}
            <CategoryForm
              key={dialog.category?.id ?? 'new'}
              category={dialog.category}
              onSubmit={handleSubmit}
              onCancel={closeDialog}
              submitting={saving}
              error={formError}
            />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.activa ? 'Desactivar categoría' : 'Reactivar categoría'}
        message={
          toggleTarget?.activa
            ? `"${toggleTarget?.nombre}" y sus productos dejan de verse en la tienda. Los pedidos y estadísticas no se pierden.`
            : `"${toggleTarget?.nombre}" vuelve a mostrarse en la tienda.`
        }
        confirmLabel={toggleTarget?.activa ? 'Desactivar' : 'Reactivar'}
        loading={toggling}
        error={toggleError}
        onConfirm={confirmToggle}
        onClose={() => setToggleTarget(null)}
      />
    </>
  )
}
