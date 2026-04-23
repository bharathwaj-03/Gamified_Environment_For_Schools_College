import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'

import BackgroundMusic from "./BackgroundMusic.jsx"
import McqSystem, { useMcqState, McqUI, HeartsDisplay, HeartBreakAnimation } from "./McqSystem.jsx";


function CityRoad({ gameState, isLoading }) {
  const SEGMENT_LENGTH = 110
  const TOTAL_SEGMENTS = 2
  const ROAD_SPEED = 20

  const roadRefs = useRef([])
  const { scene } = useGLTF('/assets/fullcity.glb')
  
  const citySegments = useMemo(() => {
    const segments = []
    for (let i = 0; i < TOTAL_SEGMENTS; i++) {
      const cityClone = scene.clone()
      cityClone.position.set(0, -1, -i * SEGMENT_LENGTH)
      cityClone.rotation.set(0, -Math.PI / 2, 0)
      cityClone.scale.set(8, 8, 8)
      
      cityClone.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = false
          child.receiveShadow = false
          child.matrixAutoUpdate = false
          child.updateMatrix()
        }
      })
      
      segments.push(cityClone)
    }
    return segments
  }, [scene])

  useFrame((_, delta) => {
    if (isLoading || gameState !== 'playing') return
    
    const speed = ROAD_SPEED * delta

    citySegments.forEach((segment, index) => {
      if (segment) {
        segment.position.z += speed
        
        if (segment.position.z > SEGMENT_LENGTH) {
          segment.position.z -= SEGMENT_LENGTH * TOTAL_SEGMENTS
        }
        
        segment.updateMatrix()
      }
    })
  })

  return (
    <>
      {citySegments.map((segment, index) => (
        <primitive key={index} object={segment} />
      ))}
    </>
  )
}

function BoyModel({ currentLane, boyRef, gameState, isLoading }) {
  const group = useRef()
  const { scene, animations } = useGLTF('/assets/male_run.glb')
  const { actions, mixer } = useAnimations(animations, group)
  const [targetX, setTargetX] = useState(-6)
  const runActionRef = useRef(null)
  const lerpFactor = 0.15
  
  useEffect(() => {
    if (animations && animations.length > 0) {
      console.log('Available animations:', animations.map(anim => anim.name))
    }
  }, [animations])
  
  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = false
          child.receiveShadow = false
        }
      })
    }
  }, [scene])

  useEffect(() => {
    if (actions) {
      const possibleNames = [
        'Armature|mixamo.com|Layer0',
        'mixamo.com', 
        'Running',
        'run',
        'Run',
        'Jog',
        'jog',
        'Jogging',
        'Take 001',
        'Animation',
        'Armature|Run',
        'Armature|Running',
        'Armature|Jog',
        'Armature.001|mixamo.com|Layer0',
        'Scene'
      ]
      
      let runAction = null
      
      for (const name of possibleNames) {
        if (actions[name]) {
          runAction = actions[name]
          console.log(`Using animation: ${name}`)
          break
        }
      }
      
      if (!runAction && Object.keys(actions).length > 0) {
        const firstAnimationName = Object.keys(actions)[0]
        runAction = actions[firstAnimationName]
        console.log(`Using first available animation: ${firstAnimationName}`)
      }
      
      if (runAction) {
        runActionRef.current = runAction
        
        if (!isLoading && gameState === 'playing') {
          runAction.reset()
          runAction.setLoop(THREE.LoopRepeat, Infinity)
          runAction.clampWhenFinished = false
          runAction.timeScale = 0.8
          runAction.play()
        } else {
          runAction.stop()
        }
      } else {
        console.warn('No suitable animation found. Available actions:', Object.keys(actions))
      }
    }
    
    return () => {
      if (runActionRef.current) {
        runActionRef.current.stop()
      }
    }
  }, [actions, gameState, isLoading])

  useFrame((_, delta) => {
    if (isLoading) return
    
    if (gameState === 'playing' && mixer) {
      mixer.update(delta)
    }

    if (boyRef.current && gameState === 'playing') {
      const currentX = boyRef.current.position.x
      const newX = currentX + (targetX - currentX) * lerpFactor
      
      boyRef.current.position.set(newX, 0.2, 0)
    }
  })

  useEffect(() => {
    const lanePositions = [-9, -6, -3]
    setTargetX(lanePositions[currentLane])
  }, [currentLane])

  return (
    <group ref={group}>
      <primitive
        ref={boyRef}
        object={scene}
        scale={0.25}
        rotation={[0, Math.PI, 0]}
        position={[-6, 0.4, 0]}
      />
    </group>
  )
}

function CameraController({ boyRef, isLoading }) {
  const { camera } = useThree()
  const cameraOffset = useRef(new THREE.Vector3(0, 0.9, 1))
  const lookAtTarget = useRef(new THREE.Vector3())
  
  useFrame(() => {
    if (isLoading) return
    
    if (boyRef?.current) {
      const boyPosition = boyRef.current.position
      
      camera.position.set(
        boyPosition.x + cameraOffset.current.x,
        cameraOffset.current.y,
        boyPosition.z + cameraOffset.current.z
      )
      
      lookAtTarget.current.set(boyPosition.x, boyPosition.y, boyPosition.z - 20)
      camera.lookAt(lookAtTarget.current)
    }
  })
  
  return null
}

function GameLogic({ setCurrentLane, gameState, isLoading }) {
  const keysPressed = useRef(new Set())
  const lastMoveTime = useRef(0)
  const MOVE_COOLDOWN = 150
  
  
  useEffect(() => {
    if (isLoading || gameState !== 'playing') return
    
    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase()
      keysPressed.current.add(key)
      
      const now = Date.now()
      if (now - lastMoveTime.current < MOVE_COOLDOWN) return
      
      if ((key === 'arrowleft' || key === 'a') && !keysPressed.current.has('arrowright') && !keysPressed.current.has('d')) {
        setCurrentLane(prev => Math.max(0, prev - 1))
        lastMoveTime.current = now
      }
      if ((key === 'arrowright' || key === 'd') && !keysPressed.current.has('arrowleft') && !keysPressed.current.has('a')) {
        setCurrentLane(prev => Math.min(2, prev + 1))
        lastMoveTime.current = now
      }
    }
    
    const handleKeyUp = (event) => {
      keysPressed.current.delete(event.key.toLowerCase())
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      keysPressed.current.clear()
    }
  }, [setCurrentLane, gameState, isLoading])
  
  return null
}

export function Model({ 
  onLoaded, 
  onScoreUpdate, 
  onGameStateChange, 
  gameState, 
  score, 
  mcqState, 
  isLoading,
  mcqData,
  gameSession,
  currentLane,
  setCurrentLane
}) {
  const boyRef = useRef();
  const scoreTimerRef = useRef(null);

  useEffect(() => {
    if (isLoading) return
    
    if (gameState === 'playing') {
      scoreTimerRef.current = setInterval(() => {
        onScoreUpdate(prevScore => prevScore + 5)
      }, 1000)
    } else {
      if (scoreTimerRef.current) {
        clearInterval(scoreTimerRef.current)
        scoreTimerRef.current = null
      }
    }
    
    return () => {
      if (scoreTimerRef.current) {
        clearInterval(scoreTimerRef.current)
        scoreTimerRef.current = null
      }
    }
  }, [gameState, onScoreUpdate, isLoading])


  const handleCollision = useCallback(() => {
    onGameStateChange('gameOver');
  }, [onGameStateChange]);

  useEffect(() => {
    if (onLoaded) {
      console.log('Model component mounted, calling onLoaded');
      onLoaded();
    }
  }, [onLoaded]);

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[0, 10, 5]} intensity={3} castShadow={false} />
      <CityRoad gameState={gameState} isLoading={isLoading} />
      <BoyModel currentLane={currentLane} boyRef={boyRef} gameState={gameState} isLoading={isLoading} />
      <CameraController boyRef={boyRef} isLoading={isLoading} />
      
      <McqSystem
        gameState={gameState}
        boyRef={boyRef}
        onScoreUpdate={onScoreUpdate}
        mcqData={mcqData}
        mcqState={mcqState}
        onGameStateChange={onGameStateChange}
        isLoading={isLoading}
        gameSession={gameSession}
      />

      <BackgroundMusic 
        gameState={gameState}
        musicPath="/assets/mission_impossible.mp3"
        volume={0.3}
        fadeInDuration={2000}
        fadeOutDuration={1500}
      />

      <GameLogic 
        setCurrentLane={setCurrentLane}
        gameState={gameState} 
        isLoading={isLoading}
      />
    </>
  );
}

export { McqUI, useMcqState, HeartsDisplay, HeartBreakAnimation }

useGLTF.preload('/assets/fullcity.glb')
useGLTF.preload('/assets/boy_run.glb')