import type { ReactNode } from 'react';
import { UI_SPRITES } from '../game/sprites';
import { FullscreenIcon, SoundIcon } from './HudIcons';

function ModalFrame({
  title,
  subtitle,
  medallion,
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  medallion?: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="stone-frame w-full max-w-sm rounded-[20px] p-6 text-center relative overflow-hidden">
        {/* Real wrought-iron thorn corner ornaments */}
        <img
          src={UI_SPRITES.cornerTL}
          alt=""
          draggable={false}
          aria-hidden="true"
          className="absolute top-1.5 left-1.5 w-12 pointer-events-none opacity-75"
        />
        <img
          src={UI_SPRITES.cornerTR}
          alt=""
          draggable={false}
          aria-hidden="true"
          className="absolute top-1.5 right-1.5 w-12 pointer-events-none opacity-75"
        />

        {medallion && (
          <img
            src={medallion}
            alt=""
            draggable={false}
            aria-hidden="true"
            className="w-14 h-14 mx-auto mb-2 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
          />
        )}

        <h2 className="font-display text-3xl font-bold tracking-wide text-[#f0e2c8]">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-[#b9a68a]">{subtitle}</p>}
        <div className="mt-4 h-px bg-gradient-to-r from-transparent via-[#9f7d4e]/55 to-transparent" />
        <div className="mt-5 relative z-10">{children}</div>
      </div>
    </div>
  );
}

export function PauseModal({
  muted,
  isFullscreen,
  onToggleMute,
  onToggleFullscreen,
  onResume,
  onRestart,
  onToTitle,
  onShowRules,
}: {
  muted: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onResume: () => void;
  onRestart: () => void;
  onToTitle: () => void;
  onShowRules: () => void;
}) {
  return (
    <ModalFrame
      title="Пауза"
      subtitle="Ночь ждёт вашего хода"
      medallion={UI_SPRITES.medallionPawIron}
      onClose={onResume}
    >
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-3 rounded-xl font-semibold text-base bg-[#8f4c24] hover:bg-[#a85b2c] text-[#fff4de] transition-colors shadow-lg cursor-pointer"
          style={{ boxShadow: 'inset 0 1px 0 rgba(255,214,158,0.35), 0 0 0 1px rgba(196,154,96,0.45)' }}
        >
          Продолжить
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="w-full py-2.5 px-4 rounded-xl font-medium text-sm bg-[#221f1c] hover:bg-[#2d2925] text-[#e6dac3] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          style={{ boxShadow: '0 0 0 1px rgba(138,118,92,0.28)' }}
        >
          <SoundIcon muted={muted} className="w-5 h-5" />
          <span>{muted ? 'Звук выключен' : 'Звук включён'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="w-full py-2.5 px-4 rounded-xl font-medium text-sm bg-[#221f1c] hover:bg-[#2d2925] text-[#e6dac3] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          style={{ boxShadow: '0 0 0 1px rgba(138,118,92,0.28)' }}
        >
          <FullscreenIcon active={isFullscreen} className="w-5 h-5" />
          <span>{isFullscreen ? 'Выйти из полного экрана' : 'На весь экран'}</span>
        </button>

        <button
          type="button"
          onClick={onShowRules}
          className="w-full py-2.5 rounded-xl font-medium text-sm bg-[#221f1c] hover:bg-[#2d2925] text-[#e6dac3] transition-colors cursor-pointer"
          style={{ boxShadow: '0 0 0 1px rgba(138,118,92,0.28)' }}
        >
          Правила игры
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 rounded-xl font-medium text-sm bg-[#221f1c] hover:bg-[#2d2925] text-[#e6dac3] transition-colors cursor-pointer"
          style={{ boxShadow: '0 0 0 1px rgba(138,118,92,0.28)' }}
        >
          Начать уровень заново
        </button>

        <button
          type="button"
          onClick={onToTitle}
          className="w-full py-2 rounded-xl font-medium text-sm text-[#a6957e] hover:text-[#e6dac3] transition-colors cursor-pointer"
        >
          На главный экран
        </button>
      </div>
    </ModalFrame>
  );
}

export function RulesModal({
  onClose,
  level,
  targetScore,
}: {
  onClose: () => void;
  level?: number;
  targetScore?: number;
}) {
  return (
    <ModalFrame
      title="Правила"
      subtitle="Как играть в «Тени Лап»"
      medallion={UI_SPRITES.iconClawPaw}
      onClose={onClose}
    >
      <div className="text-left space-y-3 text-sm text-[#d9cbb2] leading-relaxed">
        {targetScore !== undefined && (
          <div
            className="rounded-xl bg-[#191511] px-3.5 py-2.5 text-[#f4e2bc]"
            style={{ boxShadow: 'inset 0 1px 0 rgba(235,196,122,0.2), 0 0 0 1px rgba(196,154,96,0.38)' }}
          >
            <strong className="text-[#f0c772]">Цель{level ? ` уровня ${level}` : ''}:</strong> наберите{' '}
            <span className="tabular-nums font-bold">{targetScore}</span> очков на шкале прогресса, чтобы открыть следующий уровень.
          </div>
        )}
        <p>
          <strong className="text-[#ebc47a]">1. Ставьте котов на поле:</strong> перетаскивайте фигуру (на телефоне она держится над пальцем и примагничивается) или выбирайте в лотке и нажимайте на клетку 6×6.
        </p>
        <p>
          <strong className="text-[#ebc47a]">2. Очищайте линии:</strong> полностью заполненный ряд или столбец исчезает и приносит комбо-очки.
        </p>
        <p>
          <strong className="text-[#ebc47a]">3. Ломайте печати:</strong> очистка линии через рунную печать снимает её заряд и даёт большой бонус.
        </p>
        <p>
          <strong className="text-[#ebc47a]">4. Берегите лапки:</strong> если ходов не останется, одна лапка вызовет разлом самой заполненной линии. После проигрыша очки за уже пройденные уровни сохраняются.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full py-3 rounded-xl font-semibold text-base bg-[#8f4c24] hover:bg-[#a85b2c] text-[#fff4de] transition-colors cursor-pointer"
        style={{ boxShadow: 'inset 0 1px 0 rgba(255,214,158,0.35), 0 0 0 1px rgba(196,154,96,0.45)' }}
      >
        Понятно
      </button>
    </ModalFrame>
  );
}

export function VictoryModal({
  level,
  chapter,
  score,
  bestScore,
  linesCleared,
  sealsBroken,
  onNextLevel,
  onToTitle,
}: {
  level: number;
  chapter: string;
  score: number;
  bestScore: number;
  linesCleared: number;
  sealsBroken: number;
  onNextLevel: () => void;
  onToTitle: () => void;
}) {
  return (
    <ModalFrame
      title="Уровень пройден"
      subtitle={`${chapter} · Уровень ${level}`}
      medallion={UI_SPRITES.medallionEmerald}
    >
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="rounded-xl bg-[#141210] py-2.5 px-2" style={{ boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.65)' }}>
          <div className="text-[11px] text-[#9e8e76]">Счёт</div>
          <div className="font-display text-2xl font-bold text-[#f2d699] tabular-nums">{score}</div>
        </div>
        <div className="rounded-xl bg-[#141210] py-2.5 px-2" style={{ boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.65)' }}>
          <div className="text-[11px] text-[#9e8e76]">Линий</div>
          <div className="font-display text-2xl font-bold text-[#e8dcc6] tabular-nums">{linesCleared}</div>
        </div>
        <div className="rounded-xl bg-[#141210] py-2.5 px-2" style={{ boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.65)' }}>
          <div className="text-[11px] text-[#9e8e76]">Печатей</div>
          <div className="font-display text-2xl font-bold text-[#d48b94] tabular-nums">{sealsBroken}</div>
        </div>
      </div>

      <p className="text-xs text-[#9f917a] mb-5 tabular-nums">Рекорд: {bestScore}</p>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          data-start="true"
          onClick={onNextLevel}
          className="w-full py-3 rounded-xl font-semibold text-base bg-[#8f4c24] hover:bg-[#a85b2c] text-[#fff4de] transition-colors shadow-lg cursor-pointer"
          style={{ boxShadow: 'inset 0 1px 0 rgba(255,214,158,0.35), 0 0 0 1px rgba(196,154,96,0.45)' }}
        >
          Следующий уровень
        </button>
        <button
          type="button"
          onClick={onToTitle}
          className="w-full py-2 rounded-xl font-medium text-sm text-[#a6957e] hover:text-[#e6dac3] transition-colors cursor-pointer"
        >
          На главный экран
        </button>
      </div>
    </ModalFrame>
  );
}

export function GameOverModal({
  level,
  chapter,
  progress,
  score,
  keptScore = 0,
  bestScore,
  onRetry,
  onToTitle,
}: {
  level: number;
  chapter: string;
  progress: number;
  score: number;
  keptScore?: number;
  bestScore: number;
  onRetry: () => void;
  onToTitle: () => void;
}) {
  return (
    <ModalFrame
      title="Тьма сгустилась"
      subtitle={`${chapter} · Уровень ${level}`}
      medallion={UI_SPRITES.medallionRuby}
    >
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="rounded-xl bg-[#141210] py-2.5 px-2" style={{ boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.65)' }}>
          <div className="text-[11px] text-[#9e8e76]">Прогресс</div>
          <div className="font-display text-2xl font-bold text-[#e09d9d] tabular-nums">{progress}%</div>
        </div>
        <div className="rounded-xl bg-[#141210] py-2.5 px-2" style={{ boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.65)' }}>
          <div className="text-[11px] text-[#9e8e76]">Счёт</div>
          <div className="font-display text-2xl font-bold text-[#f2d699] tabular-nums">{score}</div>
        </div>
        <div className="rounded-xl bg-[#141210] py-2.5 px-2" style={{ boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.65)' }}>
          <div className="text-[11px] text-[#9e8e76]">Рекорд</div>
          <div className="font-display text-2xl font-bold text-[#e8dcc6] tabular-nums">{bestScore}</div>
        </div>
      </div>

      {keptScore > 0 && (
        <p className="text-xs text-[#cbb592] mb-4 tabular-nums">
          За пройденные уровни сохранено: <strong className="text-[#f2d699]">{keptScore}</strong> очк.
        </p>
      )}
      {keptScore <= 0 && <div className="mb-2" />}

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          data-start="true"
          onClick={onRetry}
          className="w-full py-3 rounded-xl font-semibold text-base bg-[#7c2b2f] hover:bg-[#94353a] text-[#fff2ee] transition-colors shadow-lg cursor-pointer"
          style={{ boxShadow: 'inset 0 1px 0 rgba(255,198,190,0.28), 0 0 0 1px rgba(196,112,112,0.45)' }}
        >
          Попробовать снова
        </button>
        <button
          type="button"
          onClick={onToTitle}
          className="w-full py-2 rounded-xl font-medium text-sm text-[#a6957e] hover:text-[#e6dac3] transition-colors cursor-pointer"
        >
          На главный экран
        </button>
      </div>
    </ModalFrame>
  );
}
