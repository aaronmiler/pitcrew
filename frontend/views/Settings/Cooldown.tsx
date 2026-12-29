import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"

import { errorMessage } from "../../lib/format"
import { apiSettings } from "../../lib/routes"
import type { Settings as ISettings } from "../../types"

const Cooldown = ({ settings }: { settings: ISettings | undefined }) => {
  const [days, setDays] = useState("")
  const [notice, setNotice] = useState<string | null>(null)

  const queryClient = useQueryClient()

  useEffect(() => {
    if (settings) setDays(String(settings.cooldownDays))
  }, [settings])

  const save = useMutation({
    mutationFn: () => apiSettings.update({ data: { setting: { cooldownDays: Number(days) } } }),
    onSuccess: () => {
      setNotice("Saved.")
      queryClient.invalidateQueries({ queryKey: ["settings"] })
    },
  })

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={handleSave} className="card space-y-3">
      <h2 className="card-title">Cooldown</h2>
      <p className="text-sm text-muted">
        Low and medium advisories that only GitHub has wait until the fix release is this old. Zero turns it off.
      </p>
      <div className="flex items-center gap-2 text-sm">
        <input
          type="number"
          min={0}
          max={90}
          className="form-input w-20"
          aria-label="Cooldown (days)"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />
        <span>days</span>
      </div>
      {notice && <p className="text-sm text-muted">{notice}</p>}
      {save.error && <p className="text-sm text-flag-red">{errorMessage(save.error)}</p>}
      <button type="submit" className="btn btn--secondary" disabled={save.isPending}>
        Save
      </button>
    </form>
  )
}

export default Cooldown
