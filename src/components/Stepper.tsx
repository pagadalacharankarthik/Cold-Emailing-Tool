import { StepProgress } from "./StepProgress";

interface StepperProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  founderId?: string;
}

export function Stepper({ currentStep, founderId }: StepperProps) {
  return <StepProgress currentStep={currentStep} founderId={founderId} />;
}
