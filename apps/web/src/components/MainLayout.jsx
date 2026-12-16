import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BackToTopButton,
  Footer,
  Navbar,
  WhatsAppButton,
} from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { portalApi } from '../services/portalApi.js';
import { useAuthStore } from '../stores/useAuthStore.js';
import { QuoteModal } from './QuoteModal.jsx';

export function MainLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, accessToken, clearSession } = useAuthStore();

  const { data: siteConfig } = useQuery({
    queryKey: ['public-config'],
    queryFn: publicApi.getPublicConfig,
    staleTime: 60_000,
  });

  const { data: publicNotifications = [] } = useQuery({
    queryKey: ['public-notifications'],
    queryFn: publicApi.getPublicNotifications,
    enabled: !accessToken,
    staleTime: 60_000,
  });

  const { data: myNotifications = [] } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: portalApi.getMyNotifications,
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: portalApi.markNotificationRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: portalApi.markAllNotificationsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-notifications'] }),
  });

  const handleNotificationNavigate = (item) => {
    if (item?.directPath) {
      navigate(item.directPath);
      return;
    }
    if (item?.relatedEntity?.kind === 'booking' && item.relatedEntity.id) {
      navigate(`/portal/bookings/${item.relatedEntity.id}`);
    } else if (item?.relatedEntity?.kind === 'payment') {
      navigate('/portal/payments');
    } else if (item?.relatedEntity?.kind === 'ticket') {
      navigate('/portal/support');
    } else if (accessToken) {
      navigate('/portal/notifications');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAFF] text-[#0F172A]">
      <Navbar
        siteConfig={siteConfig}
        user={user}
        onSignOut={() => {
          clearSession();
          navigate('/login', { replace: true });
        }}
        notifications={accessToken ? myNotifications : publicNotifications}
        onMarkNotificationRead={(id) => accessToken && markReadMutation.mutate(id)}
        onMarkAllNotificationsRead={() => accessToken && markAllMutation.mutate()}
        onNotificationNavigate={handleNotificationNavigate}
      />
      <main className="flex-1">
        <Outlet context={{ siteConfig }} />
      </main>
      <Footer siteConfig={siteConfig} />
      <WhatsAppButton phone={siteConfig?.whatsappNumber || '919205535973'} />
      <BackToTopButton />
      <QuoteModal />
    </div>
  );
}
