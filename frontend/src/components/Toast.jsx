import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

export default function Toast({ toast }) {
  if (!toast) return null
  return (
    <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 px-4">
      <div className="animate-modal-in flex items-center gap-2 rounded-full border border-white/15 bg-[#171614] px-4 py-2.5 text-xs font-medium text-[#FAF8F5] shadow-xl">
        {toast.tone === 'error' ? (
          <AlertCircle className="h-4 w-4 text-[#E38686]" />
        ) : toast.tone === 'info' ? (
          <Info className="h-4 w-4 text-[#A4CEBE]" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-[#68B097]" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  )
}
