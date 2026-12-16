'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { LoginResponse } from '@/lib/api';
import { LoginCulturalView } from '@/components/LoginCulturalView';

export default function LoginPage() {
  const router = useRouter();
  const { carregarDadosIniciais } = useApp();

  const handleLoginSucesso = async (user: LoginResponse) => {
    await carregarDadosIniciais(user);
    router.push('/direcionamento');
  };

  return <LoginCulturalView onLoginSucesso={handleLoginSucesso} />;
}
