import React, { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchStatusBanner, StatusBanner } from '../services/statusBanner';

interface StatusBannerProps {
  className?: string;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({ className }) => {
  const queryClient = useQueryClient();
  
  const { data: banner, isLoading } = useQuery<StatusBanner>({
    queryKey: ['statusBanner'],
    queryFn: fetchStatusBanner,
    refetchInterval: 60000, // 60초마다 폴링
  });

  useEffect(() => {
    // 폴링 타이머 설정
    const timer = setInterval(() => {
      queryClient.invalidateQueries(['statusBanner']);
    }, 60000);
    
    return () => clearInterval(timer);
  }, [queryClient]);

  if (isLoading || !banner || banner.level === 'healthy') {
    return null;
  }

  const getBannerStyle = () => {
    switch (banner.level) {
      case 'warning':
        return 'bg-yellow-100 border-yellow-400 text-yellow-800';
      case 'critical':
        return 'bg-red-100 border-red-400 text-red-800';
      default:
        return 'bg-green-100 border-green-400 text-green-800';
    }
  };

  return (
    <div className={`border-l-4 p-4 mb-4 ${getBannerStyle()} ${className || ''}`}>
      <div className="flex">
        <div className="ml-3">
          <p className="text-sm font-medium">
            {banner.message}
          </p>
          <p className="text-xs mt-1">
            업데이트: {new Date(banner.updatedAt).toLocaleString('ko-KR')}
          </p>
        </div>
      </div>
    </div>
  );
};



