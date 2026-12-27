import { X, Volume2, VolumeX } from 'lucide-react';
import { AimSettings, CROSSHAIR_COLORS, CrosshairStyle } from '@/types/game';
import { sensitivityToCm360 } from '@/lib/aimUtils';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';

interface SettingsModalProps {
  open: boolean;
  settings: AimSettings;
  onChange: (patch: Partial<AimSettings>) => void;
  onClose: () => void;
}

const STYLES: Array<{ id: CrosshairStyle; label: string }> = [
  { id: 'dot', label: 'Dot' },
  { id: 'cross', label: 'Cross' },
  { id: 'circle', label: 'Ring' },
];

const SENS_PRESETS = [
  { label: 'Low', value: 0.5 },
  { label: 'Med', value: 1.0 },
  { label: 'High', value: 1.6 },
  { label: 'Pro+', value: 2.2 },
];

export const SettingsModal = ({ open, settings, onChange, onClose }: SettingsModalProps) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="aimlab-panel w-full max-w-md rounded-lg p-5 shadow-2xl max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wider text-foreground">
              SETTINGS
            </h2>
            <p className="font-mono text-[11px] text-muted-foreground">
              Crosshair, visuals & audio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded border border-border text-muted-foreground hover:border-primary hover:text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Crosshair Preview */}
        <div className="mb-5 flex flex-col items-center justify-center rounded-md border border-border/80 bg-[#555960] py-6 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #3f4349 25%, transparent 25%), linear-gradient(-45deg, #3f4349 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #3f4349 75%), linear-gradient(-45deg, transparent 75%, #3f4349 75%)',
              backgroundSize: '28px 28px',
              backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0px',
            }}
          />
          <div className="relative flex h-12 w-12 items-center justify-center">
            {settings.crosshairStyle === 'dot' && (
              <div
                className="rounded-full ring-1 ring-black/60"
                style={{
                  width: Math.max(4, settings.crosshairSize * 1.1),
                  height: Math.max(4, settings.crosshairSize * 1.1),
                  backgroundColor: settings.crosshairColor,
                }}
              />
            )}
            {settings.crosshairStyle === 'cross' && (
              <div className="relative flex items-center justify-center">
                <div
                  className="absolute rounded-full"
                  style={{
                    width: settings.crosshairSize * 2 + 12,
                    height: 2,
                    backgroundColor: settings.crosshairColor,
                    boxShadow: '0 0 2px #000',
                  }}
                />
                <div
                  className="absolute rounded-full"
                  style={{
                    width: 2,
                    height: settings.crosshairSize * 2 + 12,
                    backgroundColor: settings.crosshairColor,
                    boxShadow: '0 0 2px #000',
                  }}
                />
                <div className="absolute h-2 w-2 rounded-full bg-[#555960]" />
                <div
                  className="absolute h-1 w-1 rounded-full"
                  style={{ backgroundColor: settings.crosshairColor }}
                />
              </div>
            )}
            {settings.crosshairStyle === 'circle' && (
              <div
                className="flex items-center justify-center rounded-full"
                style={{
                  width: Math.max(14, settings.crosshairSize * 2.6),
                  height: Math.max(14, settings.crosshairSize * 2.6),
                  border: `2px solid ${settings.crosshairColor}`,
                  boxShadow: '0 0 2px #000',
                }}
              >
                <div
                  className="h-1 w-1 rounded-full"
                  style={{ backgroundColor: settings.crosshairColor }}
                />
              </div>
            )}
          </div>
          <span className="relative mt-2 font-mono text-[10px] text-white/70">
            CENTER CROSSHAIR PREVIEW
          </span>
        </div>

        {/* Style */}
        <div className="mb-4">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Crosshair Style
          </p>
          <div className="grid grid-cols-3 gap-2">
            {STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChange({ crosshairStyle: s.id })}
                className={`rounded border px-3 py-2 font-mono text-xs font-semibold transition ${
                  settings.crosshairStyle === s.id
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-secondary/40 text-muted-foreground hover:border-primary/50'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Color */}
        <div className="mb-4">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Crosshair Color
          </p>
          <div className="flex items-center gap-2.5">
            {CROSSHAIR_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.name}
                aria-label={c.name}
                onClick={() => onChange({ crosshairColor: c.value })}
                className={`h-8 w-8 rounded-full border-2 transition ${
                  settings.crosshairColor === c.value
                    ? 'scale-110 border-white shadow-lg'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>
        </div>

        {/* Size */}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
            <span className="uppercase tracking-wider text-muted-foreground">Size</span>
            <span className="tabular-nums text-foreground">{settings.crosshairSize}px</span>
          </div>
          <Slider
            value={[settings.crosshairSize]}
            min={3}
            max={14}
            step={1}
            onValueChange={([v]) => onChange({ crosshairSize: v })}
          />
        </div>

        {/* Camera Sensitivity */}
        <div className="mb-5 border-b border-border pb-4">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
            <span className="uppercase tracking-wider text-muted-foreground">
              Camera Sensitivity
            </span>
            <span className="tabular-nums text-primary font-semibold">
              {settings.sensitivity.toFixed(2)}× · ~{sensitivityToCm360(settings.sensitivity)}cm/360°
            </span>
          </div>
          <Slider
            value={[settings.sensitivity]}
            min={0.2}
            max={3.0}
            step={0.05}
            onValueChange={([v]) => onChange({ sensitivity: Number(v.toFixed(2)) })}
          />
          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {SENS_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ sensitivity: p.value })}
                className={`rounded border px-2 py-1 font-mono text-[11px] font-semibold transition ${
                  Math.abs(settings.sensitivity - p.value) < 0.03
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border bg-secondary/40 text-muted-foreground hover:border-primary/50'
                }`}
              >
                {p.label} {p.value}
              </button>
            ))}
          </div>
          <p className="mt-2 font-mono text-[10px] text-muted-foreground">
            @ 800 DPI reference · applies to mouse &amp; touch drag
          </p>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-1">
          <label className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-foreground">
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-primary" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
              Sound Effects
            </span>
            <Switch
              checked={settings.soundEnabled}
              onCheckedChange={(v) => onChange({ soundEnabled: v })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span className="text-foreground">Invert Y-Axis</span>
            <Switch
              checked={settings.invertY}
              onCheckedChange={(v) => onChange({ invertY: v })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span className="text-foreground">Show Hands &amp; Pistol</span>
            <Switch
              checked={settings.showWeapon}
              onCheckedChange={(v) => onChange({ showWeapon: v })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span className="text-foreground">Target Floor Shadows</span>
            <Switch
              checked={settings.showShadows}
              onCheckedChange={(v) => onChange({ showShadows: v })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span className="text-foreground">Muzzle Flash Glow</span>
            <Switch
              checked={settings.showMuzzleFlash}
              onCheckedChange={(v) => onChange({ showMuzzleFlash: v })}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
