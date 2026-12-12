import React from 'react';
import { useNavigate } from 'react-router-dom';
import { StudioStep, useStudioStore } from '../../store/useStudioStore';

const STEPS: { step: StudioStep; title: string; route: string }[] = [
  { step: 1, title: '1. Upload Photo', route: '/studio/upload' },
  { step: 2, title: '2. Validate Image', route: '/studio/upload' },
  { step: 3, title: '3. Match Catalog', route: '/studio/recommendations' },
  { step: 4, title: '4. Select Garment', route: '/studio/recommendations' },
  { step: 5, title: '5. Virtual Try-On', route: '/studio/try-on' },
];

export const StudioStepHeader: React.FC<{ activeStep: StudioStep }> = ({ activeStep }) => {
  const navigate = useNavigate();
  const { setStep } = useStudioStore();

  return (
    <nav
      aria-label="Customer Fashion Studio Progress"
      className="mb-8 rounded-[6px] border border-[#EAE1D7] bg-[#FFFFFF] p-3 shadow-xs"
    >
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STEPS.map((item) => {
          const isCompleted = item.step < activeStep;
          const isCurrent = item.step === activeStep;
          return (
            <li key={item.step} className="min-w-0">
              <button
                type="button"
                onClick={() => {
                  setStep(item.step);
                  navigate(item.route);
                }}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex h-9 w-full items-center justify-between rounded-[4px] border px-3 text-left text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  isCurrent
                    ? 'border-[#A85238] bg-[#A85238] text-[#FFFFFF]'
                    : isCompleted
                    ? 'border-[#EAE1D7] bg-[#FBEAE1]/60 text-[#40382F] hover:border-[#A85238]'
                    : 'border-transparent bg-[#F5F0E9]/60 text-[#756B61] hover:text-[#40382F]'
                }`}
              >
                <span className="truncate">{item.title}</span>
                {isCompleted && (
                  <span aria-hidden="true" className="ml-1 shrink-0 text-[#286746]">
                    ✓
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
