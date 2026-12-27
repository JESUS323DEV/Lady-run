import { useState, type ReactNode } from 'react'

interface AccordionSection<K extends string> {
  id: K
  title: string
}

interface AccordionProps<K extends string> {
  sections: readonly AccordionSection<K>[]
  // Seccion abierta al montar (null: todas cerradas).
  initialOpen: K | null
  // Prefijo de los id de los contenidos, para enlazarlos con su cabecera.
  idPrefix: string
  // Contenido de una seccion; solo se dibuja la abierta.
  renderBody: (id: K, bodyId: string) => ReactNode
}

// Lista vertical de secciones desplegables: abrir una cierra la anterior y pulsar la abierta la
// cierra. Solo despliega; lo que hay dentro decide que hacer al elegir algo.
export default function Accordion<K extends string>({ sections, initialOpen, idPrefix, renderBody }: AccordionProps<K>) {
  const [openId, setOpenId] = useState<K | null>(initialOpen)

  return (
    <div className="lab-accordion">
      {sections.map((section) => {
        const open = section.id === openId
        const bodyId = `${idPrefix}-${section.id}`
        return (
          <section key={section.id} className="lab-accordion-item">
            <button
              type="button"
              className={open ? 'lab-accordion-header lab-accordion-header-open' : 'lab-accordion-header'}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => setOpenId(open ? null : section.id)}
            >
              {section.title}
            </button>
            {open && renderBody(section.id, bodyId)}
          </section>
        )
      })}
    </div>
  )
}
