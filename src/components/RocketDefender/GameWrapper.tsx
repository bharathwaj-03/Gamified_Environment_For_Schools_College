"use client"
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
const RocketDefenderGame = dynamic(() => import('./RocketDefenderGame'), {
  ssr: false,
  loading: () => (
    <div className="flex justify-center items-center h-screen">
      <div className="text-white text-2xl">Loading Game...</div>
    </div>
  )
});
const GameWrapper = () => {
  return (
    <Suspense fallback={
      <div className="flex justify-center items-center h-screen">
        <div className="text-white text-2xl">Loading Game...</div>
      </div>
    }>
      <RocketDefenderGame />
    </Suspense>
  );
};
export default GameWrapper;