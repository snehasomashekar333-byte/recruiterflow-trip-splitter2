import { Car, Compass, Home, Tag, Utensils } from 'lucide-react';
import type { ExpenseCategory } from '../types/expense';

interface CategoryIconProps {
  category: ExpenseCategory;
  size?: number;
}

export function CategoryIcon({ category, size = 15 }: CategoryIconProps) {
  switch (category) {
    case 'Food':
      return <Utensils size={size} aria-hidden="true" />;
    case 'Travel':
      return <Car size={size} aria-hidden="true" />;
    case 'Stay':
      return <Home size={size} aria-hidden="true" />;
    case 'Activities':
      return <Compass size={size} aria-hidden="true" />;
    case 'Other':
      return <Tag size={size} aria-hidden="true" />;
  }
}
