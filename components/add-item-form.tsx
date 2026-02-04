'use client';

import React from "react"

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AddItemFormProps {
  onAdd: (name: string, quantity: number) => Promise<unknown>;
}

export function AddItemForm({ onAdd }: AddItemFormProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsAdding(true);
    await onAdd(name.trim(), quantity);
    setName('');
    setQuantity(1);
    setIsAdding(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-card rounded-xl border p-4">
      <div className="flex gap-3">
        <Input
          type="text"
          placeholder="Ürün adı..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1"
          disabled={isAdding}
        />
        <Input
          type="number"
          min="1"
          max="99"
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          className="w-20 text-center"
          disabled={isAdding}
        />
        <Button type="submit" disabled={!name.trim() || isAdding}>
          <Plus className="w-4 h-4 mr-1.5" />
          Ekle
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        Eklenen veriler IndexedDB'ye kaydedilir. Offline olsanız bile çalışır.
      </p>
    </form>
  );
}
