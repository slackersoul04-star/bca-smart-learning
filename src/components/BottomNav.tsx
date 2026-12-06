import { BarChart3, Home, ShieldCheck, User } from 'lucide-react';
import { motion } from 'motion/react';
import type { TabId } from '../types/academic';

interface BottomNavProps {
  activeTab: TabId;
  showAdmin: boolean;
  onSelectTab: (tab: TabId) => void;
}

const ALL_NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BottomNav({
  activeTab,
  showAdmin,
  onSelectTab,
}: BottomNavProps) {
  const navItems = showAdmin
    ? ALL_NAV_ITEMS
    : ALL_NAV_ITEMS.filter((item) => item.id !== 'admin');

  return (
    <nav
      aria-label="Primary navigation"
      className="shrink-0 z-40 bg-white/95 dark:bg-[#17243A]/95 backdrop-blur-md border-t border-slate-200/90 dark:border-[#293950] pb-safe select-none"
    >
      <div
        className={`max-w-xl mx-auto grid h-[66px] px-2 py-1.5 gap-1 ${
          showAdmin ? 'grid-cols-4' : 'grid-cols-3'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-2xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2747] dark:focus-visible:ring-[#73A8FF] active:scale-95 ${
                isActive
                  ? 'text-[#0F2747] dark:text-[#F1F5F9]'
                  : 'text-slate-400 dark:text-[#A7B4C7] hover:text-slate-700 dark:hover:text-[#F1F5F9]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 32,
                  }}
                  aria-hidden="true"
                  className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl bg-[#EBF1F9] dark:bg-[#19365F]"
                />
              )}
              <Icon
                size={21}
                strokeWidth={isActive ? 2.3 : 1.9}
                className={`relative z-10 shrink-0 ${
                  isActive ? 'dark:text-[#73A8FF]' : ''
                }`}
              />
              <span
                className={`relative z-10 text-[11px] leading-none mt-1 whitespace-nowrap shrink-0 tracking-tight ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
