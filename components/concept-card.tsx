'use client';

import React from "react"

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConceptCardProps {
  title: string;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'orange' | 'red';
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const colorClasses = {
  green: 'bg-success/10 border-success/20 text-success',
  blue: 'bg-primary/10 border-primary/20 text-primary',
  orange: 'bg-warning/10 border-warning/20 text-warning',
  red: 'bg-destructive/10 border-destructive/20 text-destructive',
};

export function ConceptCard({
  title,
  icon,
  color,
  children,
  defaultOpen = false,
}: ConceptCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={cn('rounded-xl border', colorClasses[color])}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-background/50">
            {icon}
          </div>
          <span className="font-semibold">{title}</span>
        </div>
        <ChevronDown
          className={cn(
            'w-5 h-5 transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>
      
      {isOpen && (
        <div className="px-4 pb-4">
          <div className="bg-background/50 rounded-lg p-4 text-sm text-foreground">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
