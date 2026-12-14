import { useState } from 'react'
import { hasErrors, pickChanged } from '../../utils/forms'
import { validateCategory } from '../../utils/validation'
import ErrorMessage from '../ui/ErrorMessage'
import Input from '../ui/Input'
import Textarea from '../ui/Textarea'
import TextButton from '../ui/TextButton'

/**
 * Crear o editar una categoría.
 * Al editar, `onSubmit` recibe solo los campos que cambiaron.
 */
export default function CategoryForm({ category, onSubmit, onCancel, submitting = false, error }) {
  const isEdit = Boolean(category)
  const [values, setValues] = useState({
    nombre: category?.nombre ?? '',
    descripcion: category?.descripcion ?? '',
  })
  const [errors, setErrors] = useState({})

  const handleChange = (event) => setValues((prev) => ({ ...prev, [event.target.name]: event.target.value }))

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateCategory(values)
    setErrors(validation)
    if (hasErrors(validation)) return

    const payload = { nombre: values.nombre.trim(), descripcion: values.descripcion.trim() || null }

    if (isEdit) {
      onSubmit(pickChanged(category, payload))
    } else {
      if (!payload.descripcion) delete payload.descripcion
      onSubmit(payload)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-s24">
      <Input
        label="Nombre"
        name="nombre"
        maxLength={100}
        required
        value={values.nombre}
        onChange={handleChange}
        error={errors.nombre}
        hint={isEdit ? 'Cambiar el nombre también cambia la dirección (slug) de la categoría.' : undefined}
      />
      <Textarea
        label="Descripción"
        name="descripcion"
        maxLength={1000}
        rows={3}
        value={values.descripcion}
        onChange={handleChange}
        error={errors.descripcion}
      />
      <ErrorMessage error={error} />
      <div className="flex items-center justify-end gap-s24">
        {onCancel && (
          <TextButton underline={false} onClick={onCancel} className="text-muted">
            Cancelar
          </TextButton>
        )}
        <TextButton type="submit" loading={submitting} loadingText="Guardando…">
          {isEdit ? 'Guardar cambios' : 'Crear categoría'}
        </TextButton>
      </div>
    </form>
  )
}
