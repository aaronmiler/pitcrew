import { useQuery } from "@tanstack/react-query"

import { apiSettings } from "../../lib/routes"
import type { Settings as ISettings } from "../../types"
import BranchNames from "./BranchNames"
import Cooldown from "./Cooldown"
import Credentials from "./Credentials"
import KeepCurrent from "./KeepCurrent"
import PrTitles from "./PrTitles"
import Resolvers from "./Resolvers"
import TimeSaved from "./TimeSaved"

const Settings = () => {
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => apiSettings.show<ISettings>() })

  return (
    <section className="space-y-6">
      <header className="page-head">
        <span className="eyebrow">Pit config</span>
        <h1 className="page-heading">Settings</h1>
      </header>
      <PrTitles settings={settings} />
      <BranchNames settings={settings} />
      <Cooldown settings={settings} />
      <KeepCurrent settings={settings} />
      <TimeSaved settings={settings} />
      <Resolvers />
      <Credentials />
    </section>
  )
}

export default Settings
