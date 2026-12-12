export function Field({ label, unit, children }: { label: string; unit?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span><div className="inp">{children}{unit && <em>{unit}</em>}</div></label>;
}

export function Kpi({ value, unit, label, accent }: { value: string; unit?: string; label: string; accent?: boolean }) {
  return <div className={accent ? 'kpi accent' : 'kpi'}><b>{value}{unit && <small> {unit}</small>}</b><span>{label}</span></div>;
}

