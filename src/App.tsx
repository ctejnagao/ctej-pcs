import React, { useState, useEffect } from 'react';
import { 
  Activity, AlertTriangle, CheckCircle2, ChevronRight, Clock, 
  Layers, Play, Pause, RefreshCw, Search, ShieldAlert, Sliders, Box, Cpu
} from 'lucide-react';

// 10工程の定義（調色を先頭に配置）
export type ProcessStage = 
  | 'TINTING'       // 01. 調色
  | 'ORDER'         // 02. 受注
  | 'PICKING'       // 03. 倉庫出庫
  | 'WEIGHING'      // 04. 計量
  | 'MIXING'        // 05. ミキシング
  | 'EXTRUSION'     // 06. 押出
  | 'BAG_PRINTING'  // 07. 空袋印字
  | 'PACKAGING'     // 08. 包装
  | 'ASRS_ENTRY'    // 09. 自動倉庫入庫
  | 'COMPLETED';    // 10. 完成

export interface BOMItem {
  code: string;
  name: string;
  target: number;
  actual: number;
  status: 'OK' | 'TOLERANCE_WARNING' | 'PENDING';
}

export interface ProductionLot {
  lotNo: string;
  customer: string;
  productName: string;
  quantityKg: number;
  bags: number;
  dueDate: string;
  priority: 'NORMAL' | 'URGENT';
  stage: ProcessStage;
  hasAlert: boolean;
  alertMsg?: string;
  progress: number;
  bom: BOMItem[];
  metrics: {
    tinting?: { formula: string; deltaE: number; targetDeltaE: number; approved: boolean };
    mixing?: { temp: number; elapsed: number; target: number };
    extrusion?: { pressure: number; temp: number; speed: number };
    bagPrinting?: { printed: number; target: number; ocr: 'OK' | 'NG' };
    packaging?: { filled: number; target: number };
    asrs?: { pallet: string; crane: 'ACTIVE' | 'STORED' | 'WAITING' };
  };
}

const STAGES: { code: ProcessStage; label: string; phase: string; phaseColor: string }[] = [
  { code: 'TINTING', label: '01.調色', phase: '処方・準備', phaseColor: 'border-cyan-500 text-cyan-400' },
  { code: 'ORDER', label: '02.受注', phase: '処方・準備', phaseColor: 'border-cyan-500 text-cyan-400' },
  { code: 'PICKING', label: '03.出庫', phase: '処方・準備', phaseColor: 'border-cyan-500 text-cyan-400' },
  { code: 'WEIGHING', label: '04.計量', phase: '処方・準備', phaseColor: 'border-cyan-500 text-cyan-400' },
  { code: 'MIXING', label: '05.混合', phase: '化成・成形', phaseColor: 'border-blue-500 text-blue-400' },
  { code: 'EXTRUSION', label: '06.押出', phase: '化成・成形', phaseColor: 'border-blue-500 text-blue-400' },
  { code: 'BAG_PRINTING', label: '07.印字', phase: '包装パック', phaseColor: 'border-emerald-500 text-emerald-400' },
  { code: 'PACKAGING', label: '08.包装', phase: '包装パック', phaseColor: 'border-emerald-500 text-emerald-400' },
  { code: 'ASRS_ENTRY', label: '09.入庫', phase: '格納・完了', phaseColor: 'border-purple-500 text-purple-400' },
  { code: 'COMPLETED', label: '10.完成', phase: '格納・完了', phaseColor: 'border-purple-500 text-purple-400' },
];

const INITIAL_LOTS: ProductionLot[] = [
  {
    lotNo: 'PO-20260814-01',
    customer: 'トヨタ車体',
    productName: '高耐候性エポキシ 青 (A-102)',
    quantityKg: 600,
    bags: 30,
    dueDate: '本日 15:30',
    priority: 'URGENT',
    stage: 'TINTING',
    hasAlert: false,
    progress: 75,
    bom: [
      { code: 'RM-01', name: '主剤エポキシ A', target: 450, actual: 450.1, status: 'OK' },
      { code: 'RM-04', name: '青色顔料 B-2', target: 30, actual: 29.98, status: 'OK' },
      { code: 'RM-09', name: '硬化触媒', target: 120, actual: 120.0, status: 'OK' },
    ],
    metrics: {
      tinting: { formula: 'F-9024-B', deltaE: 0.18, targetDeltaE: 0.30, approved: true },
    }
  },
  {
    lotNo: 'PO-20260814-02',
    customer: 'デンソー',
    productName: '耐熱難燃ナイロン 白 (N-400)',
    quantityKg: 1000,
    bags: 40,
    dueDate: '本日 17:00',
    priority: 'NORMAL',
    stage: 'EXTRUSION',
    hasAlert: true,
    alertMsg: 'ダイス温度が一時的に上限値に接近 (+3.8℃)',
    progress: 45,
    bom: [
      { code: 'RM-21', name: 'PA66 ベースレジン', target: 800, actual: 800.2, status: 'OK' },
      { code: 'RM-88', name: '難燃添加剤', target: 200, actual: 199.5, status: 'OK' },
    ],
    metrics: {
      extrusion: { pressure: 14.8, temp: 188.5, speed: 34.2 },
    }
  },
  {
    lotNo: 'PO-20260814-03',
    customer: 'アイシン',
    productName: '導電性ポリマー 黒 (CP-09)',
    quantityKg: 400,
    bags: 20,
    dueDate: '本日 18:30',
    priority: 'NORMAL',
    stage: 'BAG_PRINTING',
    hasAlert: false,
    progress: 85,
    bom: [
      { code: 'RM-11', name: '導電カーボン', target: 120, actual: 120.1, status: 'OK' },
      { code: 'RM-03', name: 'PP ポリマー', target: 280, actual: 279.8, status: 'OK' },
    ],
    metrics: {
      bagPrinting: { printed: 17, target: 20, ocr: 'OK' },
    }
  },
  {
    lotNo: 'PO-20260814-04',
    customer: '三菱ケミカル',
    productName: '透明ウレタンクリヤー (U-90)',
    quantityKg: 500,
    bags: 25,
    dueDate: '明日 10:00',
    priority: 'NORMAL',
    stage: 'WEIGHING',
    hasAlert: false,
    progress: 60,
    bom: [
      { code: 'RM-51', name: 'ウレタン主剤', target: 350, actual: 350.0, status: 'OK' },
      { code: 'RM-52', name: 'イソシアネート硬化剤', target: 150, actual: 148.5, status: 'TOLERANCE_WARNING' },
    ],
    metrics: {}
  }
];

export default function App() {
  const [lots, setLots] = useState<ProductionLot[]>(INITIAL_LOTS);
  const [selectedLotNo, setSelectedLotNo] = useState<string>(INITIAL_LOTS[0].lotNo);
  const [isAutoProgress, setIsAutoProgress] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterAlertOnly, setFilterAlertOnly] = useState<boolean>(false);

  const selectedLot = lots.find(l => l.lotNo === selectedLotNo) || lots[0];

  // 次工程への自動進行シミュレーション
  useEffect(() => {
    if (!isAutoProgress) return;
    const interval = setInterval(() => {
      setLots(prev => prev.map(lot => {
        const currentIndex = STAGES.findIndex(s => s.code === lot.stage);
        if (currentIndex < STAGES.length - 1) {
          const nextStage = STAGES[currentIndex + 1].code;
          return {
            ...lot,
            stage: nextStage,
            progress: nextStage === 'COMPLETED' ? 100 : Math.floor(Math.random() * 40) + 20
          };
        }
        return lot;
      }));
    }, 4000);
    return () => clearInterval(interval);
  }, [isAutoProgress]);

  // 手動で選択ロットを次工程へ
  const handleAdvanceStage = () => {
    setLots(prev => prev.map(lot => {
      if (lot.lotNo === selectedLotNo) {
        const currentIndex = STAGES.findIndex(s => s.code === lot.stage);
        if (currentIndex < STAGES.length - 1) {
          const nextStage = STAGES[currentIndex + 1].code;
          return {
            ...lot,
            stage: nextStage,
            progress: nextStage === 'COMPLETED' ? 100 : 30
          };
        }
      }
      return lot;
    }));
  };

  const filteredLots = lots.filter(lot => {
    const matchSearch = lot.lotNo.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        lot.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        lot.customer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchAlert = filterAlertOnly ? lot.hasAlert : true;
    return matchSearch && matchAlert;
  });

  const totalLots = lots.length;
  const completedLots = lots.filter(l => l.stage === 'COMPLETED').length;
  const alertCount = lots.filter(l => l.hasAlert).length;

  return (
    <div className="flex flex-col h-screen bg-[#0B0F19] text-slate-100">
      {/* 1. TOP HEADER & KPI BAR */}
      <header className="h-16 border-b border-slate-800/80 bg-[#0F172A]/80 px-5 flex items-center justify-between backdrop-blur-md shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-mono-code font-bold tracking-wider text-cyan-400 text-base">CTEJ-PCS</span>
              <span className="text-xs text-slate-400 ml-2 font-medium">製番工程照会モニター</span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          {/* KPI Mini-Cards */}
          <div className="flex items-center gap-4 text-xs font-mono-code">
            <div className="bg-slate-900/60 px-3 py-1.5 rounded border border-slate-800 flex items-center gap-2">
              <span className="text-slate-400">仕掛製番:</span>
              <span className="text-cyan-400 font-bold text-sm">{totalLots - completedLots}件</span>
            </div>
            <div className="bg-slate-900/60 px-3 py-1.5 rounded border border-slate-800 flex items-center gap-2">
              <span className="text-slate-400">完了:</span>
              <span className="text-emerald-400 font-bold text-sm">{completedLots}件</span>
            </div>
            <div className="bg-slate-900/60 px-3 py-1.5 rounded border border-slate-800 flex items-center gap-2">
              <span className="text-slate-400">アラート:</span>
              <span className={`font-bold text-sm ${alertCount > 0 ? 'text-rose-400 animate-pulse' : 'text-slate-400'}`}>
                {alertCount}件
              </span>
            </div>
          </div>
        </div>

        {/* Controls & Search */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="製番 / 品名 / 顧客名 (Ctrl+K)"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-slate-900/90 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-64"
            />
          </div>

          <button 
            onClick={() => setFilterAlertOnly(!filterAlertOnly)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
              filterAlertOnly 
                ? 'bg-rose-950/40 border-rose-500/50 text-rose-300' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            異常のみ
          </button>

          <button 
            onClick={() => setIsAutoProgress(!isAutoProgress)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all ${
              isAutoProgress 
                ? 'bg-cyan-950/60 border-cyan-500/80 text-cyan-300 shadow-lg shadow-cyan-500/20' 
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            {isAutoProgress ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isAutoProgress ? 'シミュレーション中' : '自動進行'}
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE (SPLIT 72% / 28%) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT: 10-STAGE PIPELINE (Horizontal Matrix) */}
        <div className="flex-1 overflow-x-auto p-4 flex gap-3">
          {STAGES.map((stg, idx) => {
            const stageLots = filteredLots.filter(l => l.stage === stg.code);
            return (
              <div 
                key={stg.code} 
                className="w-56 shrink-0 flex flex-col bg-[#131B2E]/70 rounded-xl border border-slate-800/80 backdrop-blur-sm overflow-hidden"
              >
                {/* Stage Header */}
                <div className="p-3 border-b border-slate-800/80 bg-slate-900/60 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500 font-mono-code">{stg.phase}</div>
                    <div className="text-xs font-bold text-slate-200 mt-0.5">{stg.label}</div>
                  </div>
                  <span className="font-mono-code text-xs px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-cyan-400 font-semibold">
                    {stageLots.length}
                  </span>
                </div>

                {/* Stage Cards Container */}
                <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                  {stageLots.map(lot => {
                    const isSelected = lot.lotNo === selectedLotNo;
                    return (
                      <div 
                        key={lot.lotNo}
                        onClick={() => setSelectedLotNo(lot.lotNo)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          isSelected 
                            ? 'bg-slate-800/90 border-cyan-500 shadow-md shadow-cyan-500/20' 
                            : 'bg-[#182238] border-slate-800/90 hover:border-slate-700 hover:bg-slate-800/60'
                        } ${lot.hasAlert ? 'border-rose-500/80 bg-rose-950/20' : ''}`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono-code">
                          <span className={`font-bold ${lot.priority === 'URGENT' ? 'text-rose-400' : 'text-cyan-300'}`}>
                            {lot.lotNo}
                          </span>
                          <span className="text-slate-400">{lot.dueDate}</span>
                        </div>

                        <div className="text-xs font-medium text-slate-200 mt-1 line-clamp-1">
                          {lot.productName}
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                          <span>{lot.customer}</span>
                          <span>{lot.quantityKg} kg</span>
                        </div>

                        {/* Mini Progress */}
                        <div className="mt-2.5">
                          <div className="flex justify-between text-[9px] font-mono-code text-slate-400 mb-1">
                            <span>進捗</span>
                            <span>{lot.progress}%</span>
                          </div>
                          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-500 ${
                                lot.hasAlert ? 'bg-rose-500' : 'bg-cyan-500'
                              }`}
                              style={{ width: `${lot.progress}%` }}
                            />
                          </div>
                        </div>

                        {lot.hasAlert && (
                          <div className="mt-2 text-[10px] text-rose-300 flex items-center gap-1 bg-rose-950/40 p-1.5 rounded border border-rose-800/40">
                            <AlertTriangle className="w-3 h-3 shrink-0 text-rose-400" />
                            <span className="truncate">{lot.alertMsg}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT: INSPECTOR PANEL (Fixed Width) */}
        <div className="w-96 border-l border-slate-800 bg-[#0F172A] flex flex-col shrink-0">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-slate-200">製番詳細インスペクター</span>
            </div>
            <button 
              onClick={handleAdvanceStage}
              className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-medium flex items-center gap-1 shadow-sm transition-all"
            >
              次工程へ進める
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* Header info */}
            <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-code font-bold text-cyan-400 text-sm">{selectedLot.lotNo}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-cyan-950 border border-cyan-800 text-cyan-300">
                  現在: {STAGES.find(s => s.code === selectedLot.stage)?.label}
                </span>
              </div>
              <div className="text-slate-200 font-medium">{selectedLot.productName}</div>
              <div className="grid grid-cols-2 gap-2 text-slate-400 text-[11px] pt-1 border-t border-slate-800/80">
                <div>顧客: <span className="text-slate-300 font-medium">{selectedLot.customer}</span></div>
                <div>数量: <span className="text-slate-300 font-medium">{selectedLot.quantityKg} kg ({selectedLot.bags}袋)</span></div>
                <div>納期: <span className="text-slate-300 font-medium">{selectedLot.dueDate}</span></div>
                <div>優先度: <span className="text-amber-400 font-medium">{selectedLot.priority}</span></div>
              </div>
            </div>

            {/* Stage-Specific Metrics */}
            <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
              <div className="font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>工程パラメーター / 品質データ</span>
              </div>
              
              {selectedLot.metrics.tinting && (
                <div className="space-y-1.5 text-slate-400">
                  <div className="flex justify-between">
                    <span>処方コード:</span>
                    <span className="font-mono-code text-slate-200">{selectedLot.metrics.tinting.formula}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>実測色差 (ΔE):</span>
                    <span className="font-mono-code text-emerald-400 font-bold">{selectedLot.metrics.tinting.deltaE} (目標 &lt; {selectedLot.metrics.tinting.targetDeltaE})</span>
                  </div>
                  <div className="flex justify-between">
                    <span>調色承認:</span>
                    <span className="text-emerald-400 font-semibold">✓ 承認完了</span>
                  </div>
                </div>
              )}

              {selectedLot.metrics.extrusion && (
                <div className="space-y-1.5 text-slate-400">
                  <div className="flex justify-between">
                    <span>押出圧力:</span>
                    <span className="font-mono-code text-slate-200">{selectedLot.metrics.extrusion.pressure} MPa</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ダイス温度:</span>
                    <span className="font-mono-code text-rose-400 font-bold">{selectedLot.metrics.extrusion.temp} ℃ (警告)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>引取速度:</span>
                    <span className="font-mono-code text-slate-200">{selectedLot.metrics.extrusion.speed} m/min</span>
                  </div>
                </div>
              )}

              {selectedLot.metrics.bagPrinting && (
                <div className="space-y-1.5 text-slate-400">
                  <div className="flex justify-between">
                    <span>印字完了数:</span>
                    <span className="font-mono-code text-slate-200">{selectedLot.metrics.bagPrinting.printed} / {selectedLot.metrics.bagPrinting.target} 袋</span>
                  </div>
                  <div className="flex justify-between">
                    <span>カメラOCR判定:</span>
                    <span className="text-emerald-400 font-bold">ALL PASS</span>
                  </div>
                </div>
              )}

              {!selectedLot.metrics.tinting && !selectedLot.metrics.extrusion && !selectedLot.metrics.bagPrinting && (
                <div className="text-slate-500 py-2 text-center italic">この工程のセンサーデータ待機中</div>
              )}
            </div>

            {/* BOM Weighing Table */}
            <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-800">
              <div className="font-semibold text-slate-300 mb-2 flex items-center justify-between">
                <span>BOM 配合・計量実績</span>
                <span className="text-[10px] text-slate-500">公差 ±0.5%</span>
              </div>
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-800 pb-1">
                    <th className="font-normal py-1">原料名</th>
                    <th className="font-normal text-right py-1">指示(kg)</th>
                    <th className="font-normal text-right py-1">実測(kg)</th>
                    <th className="font-normal text-center py-1">判定</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono-code">
                  {selectedLot.bom.map((b, i) => (
                    <tr key={i} className="text-slate-300">
                      <td className="py-1.5 text-slate-400 truncate max-w-[110px]">{b.name}</td>
                      <td className="py-1.5 text-right">{b.target.toFixed(1)}</td>
                      <td className="py-1.5 text-right text-slate-200">{b.actual.toFixed(2)}</td>
                      <td className="py-1.5 text-center">
                        {b.status === 'OK' ? (
                          <span className="text-emerald-400">●</span>
                        ) : (
                          <span className="text-amber-400 font-bold">▲</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM ALERT TICKER */}
      <footer className="h-8 bg-slate-950 border-t border-slate-800/80 px-4 flex items-center justify-between text-[11px] font-mono-code text-slate-400 shrink-0">
        <div className="flex items-center gap-2 overflow-hidden">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-amber-400 font-semibold">[リアルタイム警告ログ]:</span>
          <span className="text-slate-300 truncate">12:05:22 [押出機#2] PO-20260814-02 ダイス温度が上限値に接近 (+3.8℃) ➔ 監視中</span>
        </div>
        <div className="flex items-center gap-3 shrink-0 text-slate-500">
          <span>SYSTEM READY</span>
          <span>SYNC: ACTIVE</span>
        </div>
      </footer>
    </div>
  );
}
