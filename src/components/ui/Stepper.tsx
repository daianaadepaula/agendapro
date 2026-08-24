import { Check } from 'lucide-react';

interface StepperProps {
  steps: string[];
  currentStep: number;
}

export function Stepper({ steps, currentStep }: StepperProps) {
  return (
    <div className="flex items-center w-full">
      {steps.map((step, idx) => {
        const isComplete = idx < currentStep;
        const isActive = idx === currentStep;
        const isLast = idx === steps.length - 1;
        return (
          <div key={step} className={`flex items-center ${isLast ? '' : 'flex-1'}`}>
            <div className="flex flex-col items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                  isComplete
                    ? 'border-teal-500 bg-teal-500 text-white'
                    : isActive
                    ? 'border-teal-500 bg-teal-500/10 text-teal-400 ring-4 ring-teal-500/20'
                    : 'border-slate-600 bg-slate-800 text-slate-500'
                }`}
              >
                {isComplete ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-semibold">{idx + 1}</span>
                )}
              </div>
              <span
                className={`text-xs font-medium whitespace-nowrap ${
                  isActive || isComplete ? 'text-slate-200' : 'text-slate-500'
                }`}
              >
                {step}
              </span>
            </div>
            {!isLast && (
              <div
                className={`mx-3 h-0.5 flex-1 rounded-full transition-all duration-300 ${
                  isComplete ? 'bg-teal-500' : 'bg-slate-700'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
