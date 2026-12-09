"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { createBarSliderMotion } from "./barSliderMotion";
import "@/styles/bar-slider.css";

type SliderItem = { image: string; title: string; description?: string };

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(callback: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
const getReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;
const getServerReducedMotion = () => false;

export function BarSlider({ items }: { items: readonly SliderItem[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [autoplayChoice, setAutoplayChoice] = useState<boolean | null>(true);
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, getReducedMotion, getServerReducedMotion);
  const autoplayEnabled = autoplayChoice ?? !reducedMotion;
  const track = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof createBarSliderMotion> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const isOpen = index !== null;
  const canLoop = items.length > 2;
  const slides = canLoop ? [...items, ...items.slice(0, 3)] : items;

  useEffect(() => {
    if (!track.current || !items.length) return;
    const controller = createBarSliderMotion(track.current, items.length, setPage);
    motion.current = controller;
    return () => { controller.destroy(); motion.current = null; };
  }, [items.length]);

  useEffect(() => {
    motion.current?.setPaused(!autoplayEnabled || isOpen);
  }, [autoplayEnabled, isOpen, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    const element = dialog.current;
    if (!element) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  if (!items.length) return null;
  const active = index === null ? null : items[index];
  const change = (offset: number) => setIndex(current => current === null ? null : (current + offset + items.length) % items.length);
  return <div className="bar-slider" data-slider-version="3" role="region" aria-label="Коктейльная карта">
    <div className="bar-slider-track" ref={track}>
      {slides.map((item, i) => {
        const originalIndex = i % items.length;
        const duplicate = i >= items.length;
        return <button key={`${i}-${item.image}`} type="button" className="slide-button" tabIndex={duplicate ? -1 : undefined} aria-hidden={duplicate || undefined} aria-label={`Увеличить фото: ${item.title}`} onClick={event => {trigger.current = event.currentTarget; setIndex(originalIndex);}}>
          <span className="slide-image"><Image src={item.image} alt={item.title} draggable={false} fill sizes="(min-width: 740px) 670px, calc(100vw - 46px)" /></span>
          <span className="screenshots-descr"><span className="name">{originalIndex + 1}. {item.title}</span>{item.description && <><span className="white-line" /><span className="message">{item.description}</span></>}</span>
        </button>;
      })}
    </div>
    <div className="bar-slider-controls">
      <div className="bar-slider-pagination" role="group" aria-label="Страницы галереи">
        {items.map((item, i) => <button key={item.image} type="button" aria-label={`Перейти к фото ${i + 1}`} aria-current={page === i ? "true" : undefined} onClick={() => motion.current?.goTo(i)} />)}
      </div>
      {canLoop && <button type="button" className="slider-autoplay" aria-label={autoplayEnabled ? "Остановить автопрокрутку" : "Возобновить автопрокрутку"} onClick={() => setAutoplayChoice(!autoplayEnabled)}><span aria-hidden="true">{autoplayEnabled ? "Ⅱ" : "▶"}</span></button>}
    </div>
    <dialog ref={dialog} className="lightbox" aria-label="Просмотр фотографий" onCancel={event => {event.preventDefault(); setIndex(null);}} onClick={event => {if (event.target === event.currentTarget) setIndex(null);}} onKeyDown={event => {if (event.key === "ArrowLeft") {event.preventDefault(); change(-1);} if (event.key === "ArrowRight") {event.preventDefault(); change(1);}}}>
      {active && <div className="lightbox-content"><button type="button" className="lightbox-close" aria-label="Закрыть" onClick={() => setIndex(null)}>×</button><button type="button" className="lightbox-prev" aria-label="Предыдущее фото" onClick={() => change(-1)}>‹</button>
        <div className="lightbox-image"><Image src={active.image} alt={active.title} fill sizes="90vw" /></div><button type="button" className="lightbox-next" aria-label="Следующее фото" onClick={() => change(1)}>›</button><p>{(index ?? 0) + 1} / {items.length} — {active.title}</p></div>}
    </dialog>
  </div>;
}
