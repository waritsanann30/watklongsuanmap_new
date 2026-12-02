import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  Home,
  MapPin,
  Moon,
  Pause,
  Play,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { CAMPUS_LOCATIONS, OVERVIEW_PRESET } from './scene/campusData';
import { SchoolMapCanvas } from './scene/SchoolMapCanvas';

function formatThaiTime(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getTimePhase(hourFloat: number): {
  label: string;
  lightsActive: boolean;
  isNightUi: boolean;
} {
  if (hourFloat >= 19.2 || hourFloat < 5.5) {
    return {
      label: 'กลางคืน · เปิดไฟอาคารและไฟถนน',
      lightsActive: true,
      isNightUi: true,
    };
  }
  if (hourFloat >= 17.0 && hourFloat < 19.2) {
    return {
      label: 'พลบค่ำ · เริ่มเปิดไฟส่องสว่าง',
      lightsActive: true,
      isNightUi: true,
    };
  }
  if (hourFloat >= 5.5 && hourFloat < 8.0) {
    return {
      label: 'ยามเช้า · แสงแดดอ่อน',
      lightsActive: false,
      isNightUi: false,
    };
  }
  return {
    label: 'กลางวัน · ท้องฟ้าแจ่มใส',
    lightsActive: false,
    isNightUi: false,
  };
}

export default function App() {
  const [selectedId, setSelectedId] = useState<string>('overview');
  const [focusTrigger, setFocusTrigger] = useState<number>(0);
  const [timeOfDay, setTimeOfDay] = useState<number>(11.5);
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const selectedLocation = useMemo(() => {
    if (selectedId === 'overview') return null;
    return CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null;
  }, [selectedId]);

  const timePhase = useMemo(() => getTimePhase(timeOfDay), [timeOfDay]);

  useEffect(() => {
    if (!autoCycle) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeOfDay((prev) => {
        const next = prev + dt * 0.75;
        return next >= 24 ? next - 24 : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoCycle]);

  const handleSelectLocation = (id: string) => {
    setSelectedId(id);
    setFocusTrigger((n) => n + 1);
    setMobileMenuOpen(false);
  };

  // Surface styling adapts cleanly between day and night without backdrop-blur over WebGL
  const panelSurface = timePhase.isNightUi
    ? 'bg-slate-900/92 text-slate-100 border border-slate-700/90 shadow-xl'
    : 'bg-white/95 text-slate-900 border border-slate-200/90 shadow-lg';

  const mutedText = timePhase.isNightUi ? 'text-slate-300' : 'text-slate-600';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Full-viewport Interactive 3D Campus */}
      <SchoolMapCanvas
        selectedId={selectedId}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        onSelectLocation={handleSelectLocation}
        focusTrigger={focusTrigger}
      />

      {/* Top Header Bar */}
      <header className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-3">
        <div
          className={`pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-xl transition-colors duration-200 ${panelSurface}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white shadow-sm">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold leading-tight truncate">
              โรงเรียนวัดคลองสวน (พิบูลธรรมขันธ์)
            </h1>
            <p className={`text-xs leading-tight truncate ${mutedText}`}>
              แผนที่โรงเรียน 3 มิติ · สไตล์ Low-Poly
            </p>
          </div>
        </div>

        {/* Top-Right Compact Utility Actions */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <div
            className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium ${panelSurface}`}
            title="ทิศเหนือชี้ไปทางด้านหลัง (อาคารเรียนไม้ 2 ชั้น)"
          >
            <Compass className="h-4 w-4 text-rose-500" />
            <span>ทิศเหนือ ↑</span>
          </div>

          <button
            type="button"
            onClick={() => handleSelectLocation('overview')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedId === 'overview'
                ? 'bg-emerald-600 text-white border border-emerald-500 shadow-md'
                : `${panelSurface} hover:bg-emerald-600 hover:text-white`
            }`}
          >
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">ภาพรวม</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${panelSurface}`}
            title={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
          >
            {showLabels ? <Eye className="h-4 w-4 text-sky-500" /> : <EyeOff className="h-4 w-4" />}
            <span className="hidden sm:inline">{showLabels ? 'ป้ายชื่อ: เปิด' : 'ป้ายชื่อ: ปิด'}</span>
          </button>

          <button
            type="button"
            onClick={() => setHudVisible((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${panelSurface}`}
            title={hudVisible ? 'ซ่อนเมนูด้านข้าง' : 'แสดงเมนูด้านข้าง'}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">{hudVisible ? 'ซ่อนเมนู' : 'แสดงเมนู'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Left Menu Trigger */}
      {hudVisible && (
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`md:hidden absolute top-20 left-3 z-20 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${panelSurface}`}
        >
          <MapPin className="h-4 w-4 text-emerald-500" />
          <span>เลือกอาคาร ({CAMPUS_LOCATIONS.length})</span>
        </button>
      )}

      {/* Left Menu: Building & Zone Selector */}
      {hudVisible && (
        <aside
          aria-label="เมนูเลือกอาคารภายในโรงเรียน"
          className={`absolute top-20 left-3 z-20 w-56 max-h-[calc(100vh-12rem)] flex flex-col rounded-xl overflow-hidden transition-transform duration-200 ${panelSurface} ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-[120%] md:translate-x-0'
          }`}
        >
          <div
            className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
              timePhase.isNightUi ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <span className="font-display text-xs font-bold tracking-wide">
              เลือกชมอาคารและสถานที่
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden p-1 rounded-md hover:bg-slate-200/50"
              aria-label="ปิดเมนู"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="overflow-y-auto p-1.5 space-y-1">
            <button
              type="button"
              onClick={() => handleSelectLocation('overview')}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs font-semibold transition-colors cursor-pointer ${
                selectedId === 'overview'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : timePhase.isNightUi
                    ? 'hover:bg-slate-800 text-slate-200'
                    : 'hover:bg-slate-100 text-slate-800'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: OVERVIEW_PRESET.accentColor }}
              />
              <span className="truncate">{OVERVIEW_PRESET.shortName}</span>
            </button>

            {CAMPUS_LOCATIONS.map((loc) => {
              const active = selectedId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelectLocation(loc.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white ring-1 ring-amber-400 shadow-sm'
                      : timePhase.isNightUi
                        ? 'hover:bg-slate-800 text-slate-200'
                        : 'hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: loc.accentColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{loc.shortName}</div>
                      <div
                        className={`text-[11px] truncate ${
                          active ? 'text-slate-300' : mutedText
                        }`}
                      >
                        {loc.zone}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>
      )}

      {/* Right Control Bar: Day / Night Time Slider */}
      {hudVisible && (
        <aside
          aria-label="แถบปรับเวลากลางวันและกลางคืน"
          className={`absolute top-20 right-3 z-20 w-48 sm:w-52 rounded-xl p-3.5 transition-colors duration-200 ${panelSurface}`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-display text-xs font-bold">เวลา กลางวัน / กลางคืน</span>
            {timePhase.isNightUi ? (
              <Moon className="h-4 w-4 text-amber-400 shrink-0" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500 shrink-0" />
            )}
          </div>

          <div className="flex items-baseline justify-between mb-1">
            <span className="font-display text-xl font-bold tabular-nums">
              {formatThaiTime(timeOfDay)}
            </span>
          </div>
          <p className={`text-[11px] leading-snug mb-3 ${mutedText}`}>{timePhase.label}</p>

          {/* Time Slider */}
          <div className="mb-3">
            <div className="h-2 rounded-full bg-gradient-to-r from-indigo-950 via-sky-400 via-50% to-indigo-950 p-0.5 flex items-center">
              <input
                type="range"
                min={0}
                max={24}
                step={0.1}
                value={timeOfDay}
                aria-label="เลื่อนปรับเวลาในโรงเรียน"
                onChange={(e) => {
                  setAutoCycle(false);
                  setTimeOfDay(parseFloat(e.target.value));
                }}
                className="time-slider w-full"
              />
            </div>
            <div className={`flex justify-between text-[10px] mt-1 tabular-nums ${mutedText}`}>
              <span>00:00</span>
              <span>12:00</span>
              <span>24:00</span>
            </div>
          </div>

          {/* Quick Time Presets */}
          <div className="grid grid-cols-2 gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={() => {
                setAutoCycle(false);
                setTimeOfDay(7.0);
              }}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                timeOfDay >= 5.5 && timeOfDay < 9.5
                  ? 'bg-amber-500 text-white'
                  : timePhase.isNightUi
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              <Sunrise className="h-3.5 w-3.5" />
              <span>เช้า</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoCycle(false);
                setTimeOfDay(12.0);
              }}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                timeOfDay >= 9.5 && timeOfDay < 16.5
                  ? 'bg-sky-500 text-white'
                  : timePhase.isNightUi
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>กลางวัน</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoCycle(false);
                setTimeOfDay(17.8);
              }}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                timeOfDay >= 16.5 && timeOfDay < 19.2
                  ? 'bg-orange-500 text-white'
                  : timePhase.isNightUi
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              <Sunset className="h-3.5 w-3.5" />
              <span>เย็น</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAutoCycle(false);
                setTimeOfDay(21.0);
              }}
              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                timeOfDay >= 19.2 || timeOfDay < 5.5
                  ? 'bg-indigo-600 text-white'
                  : timePhase.isNightUi
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>กลางคืน</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoCycle((v) => !v)}
            className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              autoCycle
                ? 'bg-emerald-600 text-white'
                : timePhase.isNightUi
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {autoCycle ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{autoCycle ? 'หยุดเวลาอัตโนมัติ' : 'เล่นรอบวันอัตโนมัติ'}</span>
          </button>
        </aside>
      )}

      {/* Bottom Compact Detail Card (when inspecting a building) or Navigation Hint */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(560px,92vw)] flex justify-center">
        {selectedLocation && hudVisible ? (
          <div className={`pointer-events-auto w-full rounded-xl p-4 ${panelSurface}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={`text-xs font-medium mb-0.5 ${mutedText}`}>
                  <span>{selectedLocation.zone}</span>
                  <span aria-hidden="true"> · </span>
                  <span>จุดสำคัญภายในโรงเรียน</span>
                </div>
                <h2 className="font-display text-base sm:text-lg font-bold leading-snug flex items-center gap-2">
                  <span
                    className="inline-block h-3 w-3 rounded-sm shrink-0"
                    style={{ backgroundColor: selectedLocation.accentColor }}
                  />
                  <span>{selectedLocation.name}</span>
                </h2>
              </div>

              <button
                type="button"
                onClick={() => handleSelectLocation('overview')}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  timePhase.isNightUi
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>ภาพรวม</span>
              </button>
            </div>

            <p className={`text-xs sm:text-sm leading-relaxed mt-2 ${mutedText}`}>
              {selectedLocation.description}
            </p>

            <div className={`mt-2.5 pt-2 border-t text-xs flex flex-wrap gap-x-2 gap-y-1 ${
              timePhase.isNightUi ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-600'
            }`}>
              {selectedLocation.highlights.map((item, idx) => (
                <span key={item}>
                  {idx > 0 && <span aria-hidden="true" className="mr-2">·</span>}
                  {item}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`pointer-events-auto px-4 py-2 rounded-xl text-xs font-medium text-center ${panelSurface}`}
          >
            ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนมุมมอง · คลิกป้ายชื่ออาคารเพื่อเข้าชม
          </div>
        )}
      </div>
    </div>
  );
}
