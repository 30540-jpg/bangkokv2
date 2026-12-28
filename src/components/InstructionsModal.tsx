import { X } from 'lucide-react';
import { TOOLS } from '../game/types';

interface InstructionsModalProps {
  onClose: () => void;
}

export function InstructionsModal({ onClose }: InstructionsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="instructions-title"
    >
      <div className="animate-modal-in modal-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e2ad42]/35 bg-[#101924] p-5 text-[#f4f1ea] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 id="instructions-title" className="font-display text-xl font-bold text-[#e2ad42]">
              คำชี้แจงการเล่นเกม
            </h2>
            <p className="mt-0.5 text-xs text-[#cbd5e1]">
              ภารกิจวิศวกรพิทักษ์กรุงเทพมหานครจากวิกฤตมรสุมทั้ง 4 ระลอก
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดคำชี้แจง"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#182536] text-[#f4f1ea] hover:border-[#e2ad42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 space-y-3.5 text-xs leading-relaxed text-[#e2e8f0] sm:text-sm">
          <section>
            <h3 className="font-display text-sm font-semibold text-[#f4f1ea]">
              1. เป้าหมายหลักของเกม
            </h3>
            <p className="mt-1 text-[#cbd5e1]">
              วางแผนป้องกันน้ำล้นตลิ่งจากแม่น้ำเจ้าพระยาและฝนตกหนักครบ 4 ระลอก
              รักษา <strong className="text-[#f4f1ea]">ความปลอดภัยเมือง</strong> ให้สูงกว่า 0%
              และปกป้องแลนด์มาร์ก 4 แห่ง (พระบรมมหาราชวัง วัดอรุณฯ สีลม-สาทร สยาม-สุขุมวิท)
            </p>
          </section>

          <section>
            <h3 className="font-display text-sm font-semibold text-[#f4f1ea]">
              2. โครงสร้างป้องกันน้ำท่วมทั้ง 4 ประเภท
            </h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {TOOLS.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-white/10 bg-[#15202e] p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-semibold sm:text-sm" style={{ color: t.accent }}>
                      [{t.key}] {t.label}
                    </span>
                    <span className="font-mono-num text-[11px] text-[#cbd5e1]">
                      {t.cost > 0 ? `฿${t.cost}M` : 'คืน 60%'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#cbd5e1]">{t.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-display text-sm font-semibold text-[#f4f1ea]">
              3. การควบคุมและปุ่มลัด
            </h3>
            <div className="mt-1.5 grid gap-1.5 text-[11px] text-[#cbd5e1] sm:grid-cols-3">
              <div className="rounded-lg border border-white/10 bg-[#15202e] px-2.5 py-1.5">
                <strong className="text-[#f4f1ea]">คลิกซ้าย:</strong> ก่อสร้าง
              </div>
              <div className="rounded-lg border border-white/10 bg-[#15202e] px-2.5 py-1.5">
                <strong className="text-[#f4f1ea]">คลิกขวา:</strong> รื้อถอน (60%)
              </div>
              <div className="rounded-lg border border-white/10 bg-[#15202e] px-2.5 py-1.5">
                <strong className="text-[#f4f1ea]">ลาก/ลูกกลิ้ง:</strong> หมุนและซูม
              </div>
              <div className="rounded-lg border border-white/10 bg-[#15202e] px-2.5 py-1.5">
                <strong className="text-[#f4f1ea]">WASD/ลูกศร:</strong> เลื่อนฉาก
              </div>
              <div className="rounded-lg border border-white/10 bg-[#15202e] px-2.5 py-1.5">
                <strong className="text-[#f4f1ea]">ปุ่ม 1–5:</strong> เลือกเครื่องมือ
              </div>
              <div className="rounded-lg border border-white/10 bg-[#15202e] px-2.5 py-1.5">
                <strong className="text-[#f4f1ea]">Space/P/M:</strong> ปล่อยน้ำ/พัก/เสียง
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-display text-sm font-semibold text-[#f4f1ea]">
              4. ระบบคะแนนและการจัดอันดับระดับประเทศ
            </h3>
            <p className="mt-1 text-xs text-[#cbd5e1]">
              คะแนนรวมคำนวณจากพื้นที่แห้งปลอดภัย โบนัสแลนด์มาร์ก (+650/แห่ง) ความหลากหลายของโครงสร้าง และงบประมาณคงเหลือ
              เมื่อเข้าสู่ระบบด้วย Google ระบบจะบันทึกสถิติและส่งคะแนนขึ้นกระดานผู้นำระดับประเทศอัตโนมัติ
            </p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span className="text-xs text-[#d8e0e8]">
              ผู้จัดทำ: <strong className="text-[#e2ad42]">นายนคเรศ สำราญสุข</strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#e2ad42] px-5 py-2 font-display text-sm font-semibold text-[#101924] transition-colors hover:bg-[#f0bf5d]"
            >
              เข้าใจแล้ว เริ่มวางแผนเลย
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
