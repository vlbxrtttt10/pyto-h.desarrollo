import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { equipmentAnomaliesApi } from '../../api/resources'
import Loader from '../../components/Loader'
import { CauseBadge, SeverityBadge } from '../../components/Badge'

const CAUSE_OPTIONS = [
  { value: '', label: 'Todas las causas' },
  { value: 'overheating', label: 'Sobrecalentamiento' },
  { value: 'overpressure', label: 'Sobrepresion' },
  { value: 'low_grease_level', label: 'Bajo nivel de grasa' },
]

const SEVERITY_OPTIONS = [
  { value: '', label: 'Todas las severidades' },
  { value: 'high', label: 'Alta' },
  { value: 'medium', label: 'Media' },
  { value: 'low', label: 'Baja' },
]

const selectClass =
  'rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'

const pageButtonClass =
  'inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'

function formatReadAt(readAt) {
  if (!readAt) return 'Fecha no disponible'
  const date = new Date(readAt)
  return Number.isNaN(date.getTime()) ? 'Fecha no disponible' : date.toLocaleString()
}

export default function Anomalias() {
  const [anomalies, setAnomalies] = useState(null)
  const [cause, setCause] = useState('')
  const [severity, setSeverity] = useState('')
  const [page, setPage] = useState(1)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    setAnomalies(null)
    setLoadError(null)
    equipmentAnomaliesApi
      .list({ cause: cause || undefined, severity: severity || undefined, page })
      .then((res) => setAnomalies(res.data))
      .catch((err) => setLoadError(err.response?.data?.message || 'No se pudieron cargar las anomalias.'))
  }, [cause, severity, page])

  // Al cambiar un filtro se vuelve a la primera pagina
  function changeFilter(setter) {
    return (e) => {
      setter(e.target.value)
      setPage(1)
    }
  }

  const lastPage = anomalies?.last_page ?? 1

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            <i className="bx bx-error-alt text-violet-400" />
            Anomalias de equipo
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Fallas detectadas automaticamente en las lecturas de sensores.
            {anomalies && ` ${anomalies.total} en total.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select value={cause} onChange={changeFilter(setCause)} className={selectClass} aria-label="Filtrar por causa">
            {CAUSE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select value={severity} onChange={changeFilter(setSeverity)} className={selectClass} aria-label="Filtrar por severidad">
            {SEVERITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {loadError ? (
        <p className="rounded-xl border border-rose-200 bg-rose-500/5 p-8 text-center text-sm text-rose-600 dark:border-rose-700/50 dark:text-rose-400">
          {loadError}
        </p>
      ) : !anomalies ? (
        <Loader />
      ) : anomalies.data.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
          No se encontraron anomalias con este filtro.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {anomalies.data.map((anomaly) => {
              const equipmentComponent = anomaly.sensor_reading?.equipment_component
              const equipment = equipmentComponent?.equipment

              return (
                <div key={anomaly.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex items-center justify-between gap-2">
                    {equipment ? (
                      <Link
                        to={`/equipos/${equipment.id}`}
                        className="text-sm font-semibold text-slate-800 hover:text-violet-600 dark:text-slate-200 dark:hover:text-violet-400"
                      >
                        {equipment.code}
                        {equipment.client && <span className="font-normal text-slate-500"> · {equipment.client}</span>}
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-slate-500">Equipo no disponible</span>
                    )}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <CauseBadge cause={anomaly.cause} />
                      <SeverityBadge severity={anomaly.severity} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {equipmentComponent?.component?.name || 'Componente no disponible'} ·{' '}
                    {formatReadAt(anomaly.sensor_reading?.read_at)}
                  </p>
                  {anomaly.explanation && (
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{anomaly.explanation}</p>
                  )}
                  <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                    Downtime estimado evitado: {Number(anomaly.estimated_downtime_hours ?? 0)} h
                  </p>
                </div>
              )
            })}
          </div>

          {lastPage > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-500">
                Mostrando {anomalies.from}–{anomalies.to} de {anomalies.total} · Pagina {anomalies.current_page} de {lastPage}
              </p>
              <div className="flex gap-2">
                <button type="button" className={pageButtonClass} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <i className="bx bx-chevron-left" /> Anterior
                </button>
                <button type="button" className={pageButtonClass} disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)}>
                  Siguiente <i className="bx bx-chevron-right" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
