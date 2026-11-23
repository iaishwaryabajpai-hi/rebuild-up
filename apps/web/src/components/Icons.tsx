import React from 'react';
import * as LucideIcons from 'lucide-react';

type IconProps = {
  size?: number | string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
};

function createIcon(IconComponent: any) {
  return function IconWrapper(props: IconProps) {
    const Component = IconComponent as any;
    return <Component {...props} />;
  };
}

export const ShieldCheck = createIcon(LucideIcons.ShieldCheck);
export const Stethoscope = createIcon(LucideIcons.Stethoscope);
export const HeartPulse = createIcon(LucideIcons.HeartPulse);
export const Activity = createIcon(LucideIcons.Activity);
export const Award = createIcon(LucideIcons.Award);
export const Truck = createIcon(LucideIcons.Truck);
export const CheckCircle2 = createIcon(LucideIcons.CheckCircle2);
export const Calendar = createIcon(LucideIcons.Calendar);
export const MessageSquare = createIcon(LucideIcons.MessageSquare);
export const Clock = createIcon(LucideIcons.Clock);
export const Sparkles = createIcon(LucideIcons.Sparkles);
export const ChevronDown = createIcon(LucideIcons.ChevronDown);
export const ChevronUp = createIcon(LucideIcons.ChevronUp);
export const ArrowRight = createIcon(LucideIcons.ArrowRight);
export const UserCheck = createIcon(LucideIcons.UserCheck);
export const Check = createIcon(LucideIcons.Check);
export const Package = createIcon(LucideIcons.Package);
export const Layers = createIcon(LucideIcons.Layers);
export const FileText = createIcon(LucideIcons.FileText);
export const CreditCard = createIcon(LucideIcons.CreditCard);
export const MapPin = createIcon(LucideIcons.MapPin);
export const X = createIcon(LucideIcons.X);
export const Syringe = createIcon(LucideIcons.Syringe);
export const Dumbbell = createIcon(LucideIcons.Dumbbell);
export const BarChart3 = createIcon(LucideIcons.BarChart3);
export const Utensils = createIcon(LucideIcons.Utensils);
export const ShoppingBag = createIcon(LucideIcons.ShoppingBag);
export const CheckCircle = createIcon(LucideIcons.CheckCircle);
export const Lock = createIcon(LucideIcons.Lock);
export const RefreshCw = createIcon(LucideIcons.RefreshCw);
