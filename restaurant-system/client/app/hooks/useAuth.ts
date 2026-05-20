"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export function useAuth() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [waiterName, setWaiterName] = useState(''); // ✅ Expose name

  useEffect(() => {
    const timer = setTimeout(() => {
      const phone = sessionStorage.getItem('waiter_phone');
      const name = sessionStorage.getItem('waiter_name');
      if (!phone) {
        router.replace('/login');
      } else {
        setWaiterName(name || '');
        setIsChecking(false);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return { isChecking, waiterName };
}