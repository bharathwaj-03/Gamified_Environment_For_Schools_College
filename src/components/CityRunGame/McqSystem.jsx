import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

export function useMcqState(gameState, mcqData, gameSession) {
  const [currentMcqIndex, setCurrentMcqIndex] = useState(0)
  const [actualQuestionIndex, setActualQuestionIndex] = useState(0)
  const [showQuestion, setShowQuestion] = useState(false)
  const [showChoices, setShowChoices] = useState(false)
  const [choiceFlashes, setChoiceFlashes] = useState({ 0: '', 1: '', 2: '', 3: '', 4: '' })
  const [distanceTraveled, setDistanceTraveled] = useState(0)
  const [hearts, setHearts] = useState(3)
  const [showHeartBreak, setShowHeartBreak] = useState(false)
  const [completedAllQuestions, setCompletedAllQuestions] = useState(false)
  const [questionsAnsweredInSession, setQuestionsAnsweredInSession] = useState(0)
  
  const distanceThreshold = 100
  
  // Track if we're in the middle of a question (for pause/resume logic)
  const [isInQuestionPhase, setIsInQuestionPhase] = useState(false)
  
  const getCircularIndex = useCallback((offset) => {
    if (!mcqData || mcqData.length === 0) return 0
    return (gameSession.startIndex + offset) % mcqData.length
  }, [mcqData, gameSession.startIndex])
  
  useEffect(() => {
    if (gameState === 'playing') {
      // Only reset everything on a truly fresh start (new game or restart after game over)
      if (gameSession.isFirstAttempt) {
        console.log('useMcqState: Fresh game start, resetting all state')
        setCurrentMcqIndex(0)
        setActualQuestionIndex(gameSession.startIndex)
        setQuestionsAnsweredInSession(0)
        setDistanceTraveled(0) // Always reset distance on fresh start
        setShowChoices(false)
        setShowQuestion(true)
        setChoiceFlashes({ 0: '', 1: '', 2: '', 3: '', 4: '' })
        setHearts(3)
        setShowHeartBreak(false)
        setCompletedAllQuestions(false)
        setIsInQuestionPhase(true)
      } else {
        // Resuming from pause - maintain current state
        console.log('useMcqState: Resuming from pause')
        // Only show question if we were in question phase and not in choices phase
        if (isInQuestionPhase && !showChoices && distanceTraveled < distanceThreshold) {
          setShowQuestion(true)
        }
      }
    } else if (gameState === 'paused') {
      // When pausing, preserve the current phase info
      console.log('useMcqState: Game paused, preserving phase info')
      setIsInQuestionPhase(showQuestion || (distanceTraveled < distanceThreshold && !showChoices))
    } else if (gameState === 'instructions' || gameState === 'gameOver') {
      // Only hide UI elements, don't reset game progress
      console.log('useMcqState: Hiding UI elements')
      setShowQuestion(false)
      setShowChoices(false)
      setIsInQuestionPhase(false)
    }
  }, [gameState, gameSession.startIndex, gameSession.isFirstAttempt])

  // Simplified effect that only handles actual question index updates
  useEffect(() => {
    if (mcqData && mcqData.length > 0) {
      setActualQuestionIndex(getCircularIndex(currentMcqIndex))
    }
  }, [currentMcqIndex, getCircularIndex, mcqData])
  
  return {
    currentMcqIndex,
    setCurrentMcqIndex,
    actualQuestionIndex,
    showQuestion,
    setShowQuestion,
    showChoices,
    setShowChoices,
    choiceFlashes,
    setChoiceFlashes,
    distanceTraveled,
    setDistanceTraveled,
    distanceThreshold,
    hearts,
    setHearts,
    showHeartBreak,
    setShowHeartBreak,
    completedAllQuestions,
    setCompletedAllQuestions,
    questionsAnsweredInSession,
    setQuestionsAnsweredInSession,
    getCircularIndex,
    isInQuestionPhase,
    setIsInQuestionPhase
  }
}

export default function McqSystem({ 
  gameState, 
  boyRef, 
  onScoreUpdate, 
  mcqData, 
  mcqState, 
  onGameStateChange, 
  isLoading,
  gameSession
}) {
  const [questionAnswered, setQuestionAnswered] = useState(false)
  const { camera } = useThree()
   
  console.log("--- McqSystem component has mounted/remounted ---");
  
  const {
    currentMcqIndex,
    setCurrentMcqIndex,
    actualQuestionIndex,
    showQuestion,
    setShowQuestion,
    showChoices,
    setShowChoices,
    choiceFlashes,
    setChoiceFlashes,
    distanceTraveled,
    setDistanceTraveled,
    distanceThreshold,
    hearts,
    setHearts,
    showHeartBreak,
    setShowHeartBreak,
    completedAllQuestions,
    setCompletedAllQuestions,
    questionsAnsweredInSession,
    setQuestionsAnsweredInSession,
    getCircularIndex,
    isInQuestionPhase,
    setIsInQuestionPhase
  } = mcqState
  
  // Make game logic state more persistent and stable
  const gameLogicState = useRef({
    distanceAccumulator: 0,
    lastDistanceUpdate: 0,
    choicesSpawned: false,
    lastCollisionTime: 0,
    frameCount: 0,
    initialized: false,
    lastGameSessionId: null,
    isResetting: false // Add flag to prevent multiple resets
  })
  
  const choiceRefs = useRef([])
  const gameStateRef = useRef(gameState)
  const isLoadingRef = useRef(isLoading)
  
  const COLLISION_COOLDOWN = 1000
  const DISTANCE_UPDATE_THRESHOLD = 0
  
  const lanePositions = [-9, -6, -3]
  const choiceSpawnDistance = -50
  const choiceDespawnDistance = 30
  
  // Create a more stable session ID
  const currentSessionId = useMemo(() => 
    `${gameSession.startIndex}-${gameSession.isFirstAttempt ? 'first' : 'resume'}-${currentMcqIndex}`,
    [gameSession.startIndex, gameSession.isFirstAttempt, currentMcqIndex]
  )
  
  const choiceObjects = useMemo(() => {
    if (!mcqData || mcqData.length === 0 || actualQuestionIndex >= mcqData.length) return []
    
    const currentMcq = mcqData[actualQuestionIndex]
    const numChoices = currentMcq.answers ? currentMcq.answers.length : 3
    const actualChoices = Math.min(numChoices, 3)
    
    return Array.from({ length: actualChoices }, (_, index) => {
      const geometry = new THREE.BoxGeometry(2, 1, 1)
      const material = new THREE.MeshBasicMaterial({ 
        color: 0x4285f4, 
        transparent: true, 
        opacity: 0.8 
      })
      const mesh = new THREE.Mesh(geometry, material)
      
      mesh.position.set(lanePositions[index], 0.5, choiceSpawnDistance)
      mesh.visible = false
      
      return {
        id: index,
        mesh,
        active: false,
        geometry,
        material,
        fixedX: lanePositions[index]
      }
    })
  }, [mcqData, actualQuestionIndex])
  
  // Update refs when state changes
  useEffect(() => {
    gameStateRef.current = gameState
  }, [gameState])
  
  useEffect(() => {
    isLoadingRef.current = isLoading
  }, [isLoading])

  // Simplified and more reliable fresh start detection
  useEffect(() => {
    const state = gameLogicState.current
    
    // Only reset when we have a true fresh start and we're not already resetting
    if (gameState === 'playing' && 
        gameSession.isFirstAttempt && 
        !state.isResetting &&
        (state.lastGameSessionId !== currentSessionId || !state.initialized)) {
      
      console.log('McqSystem: Detected fresh start - resetting game logic state')
      state.isResetting = true
      
      // Reset all game logic state
      state.distanceAccumulator = 0
      state.lastDistanceUpdate = 0
      state.choicesSpawned = false
      state.lastCollisionTime = 0
      state.frameCount = 0
      state.initialized = true
      state.lastGameSessionId = currentSessionId
      
      // Reset component state
      setQuestionAnswered(false)
      
      // Reset choice objects
      choiceObjects.forEach(choice => {
        if (choice.mesh) {
          choice.mesh.visible = false
          choice.active = false
        }
      })
      
      // Use setTimeout to prevent immediate re-triggering
      setTimeout(() => {
        state.isResetting = false
        console.log('McqSystem: Fresh start reset complete')
      }, 100)
      
    } else if (gameState === 'playing' && !gameSession.isFirstAttempt && state.initialized) {
      // Resume from pause - sync state without resetting
      console.log('McqSystem: Resume from pause - syncing state')
      state.distanceAccumulator = distanceTraveled
      state.lastDistanceUpdate = distanceTraveled
      
      if (showChoices && choiceObjects.length > 0) {
        state.choicesSpawned = true
        choiceObjects.forEach(choice => {
          if (choice.mesh) {
            choice.mesh.visible = true
            choice.active = true
          }
        })
      }
    }
  }, [gameState, gameSession.isFirstAttempt, currentSessionId, distanceTraveled, showChoices, choiceObjects])
  
  useEffect(() => {
    return () => {
      choiceObjects.forEach(choice => {
        if (choice.geometry) choice.geometry.dispose()
        if (choice.material) choice.material.dispose()
      })
    }
  }, [choiceObjects])
  
  const checkChoiceCollision = useCallback((boyPos, choiceMesh, choiceIndex) => {
    if (!choiceMesh || !boyPos) return false
    
    const boyLaneIndex = getBoyLaneIndex(boyPos.x)
    if (boyLaneIndex !== choiceIndex) return false
    
    const dz = Math.abs(boyPos.z - choiceMesh.position.z)
    const dy = Math.abs(boyPos.y - choiceMesh.position.y)
    
    return dz < 2 && dy < 1.5
  }, [])
  
  const getBoyLaneIndex = useCallback((boyX) => {
    if (boyX < -7.5) return 0
    else if (boyX > -4.5) return 2
    else return 1
  }, [])
  
  const handleChoiceSelection = useCallback((selectedIndex) => {
    if (questionAnswered || actualQuestionIndex >= mcqData.length || !mcqData[actualQuestionIndex]) return

    const currentMcq = mcqData[actualQuestionIndex]
    const selectedAnswer = currentMcq.answers[selectedIndex]
    const isCorrect = selectedAnswer === currentMcq.correctAnswer
    let newHearts = hearts;

    const newSessionCount = questionsAnsweredInSession + 1
    setQuestionsAnsweredInSession(newSessionCount)

    onScoreUpdate(prevScore => {
      const scoreChange = isCorrect ? 100 : -100
      return Math.max(0, prevScore + scoreChange)
    })

    if (!isCorrect) {
      newHearts = hearts - 1
      setHearts(newHearts)
      
      setShowHeartBreak(true)
      setTimeout(() => setShowHeartBreak(false), 2000)
    }

    const newFlashes = { 0: '', 1: '', 2: '', 3: '', 4: '' }
    const correctIndex = currentMcq.answers.findIndex(answer => answer === currentMcq.correctAnswer)
    
    if (isCorrect) {
      newFlashes[selectedIndex] = 'correct'
    } else {
      newFlashes[selectedIndex] = 'wrong'
      if (correctIndex !== -1) {
        newFlashes[correctIndex] = 'correct'
      }
    }
    
    setChoiceFlashes(newFlashes)
    setQuestionAnswered(true)

    // Hide question only after collision happens
    setShowQuestion(false)

    choiceObjects.forEach(choice => {
      if (choice.mesh) {
        choice.mesh.visible = false
        choice.active = false
      }
    })

    setTimeout(() => {
      setChoiceFlashes({ 0: '', 1: '', 2: '', 3: '', 4: '' })
      setShowChoices(false)
      setQuestionAnswered(false)
      gameLogicState.current.choicesSpawned = false
      setIsInQuestionPhase(false)
      
      if (newHearts <= 0) {
        onGameStateChange('gameOver', 'hearts', newSessionCount);
        return;
      }

      if (newSessionCount >= 10) {
        setCompletedAllQuestions(true);
        onGameStateChange('gameOver', 'completed', newSessionCount);
        return;
      }
      
      const nextRelativeIndex = currentMcqIndex + 1
      setCurrentMcqIndex(nextRelativeIndex)
      gameLogicState.current.distanceAccumulator = 0
      gameLogicState.current.lastDistanceUpdate = 0
      setDistanceTraveled(0)
      
      setTimeout(() => {
        if (gameStateRef.current === 'playing') {
          setShowQuestion(true)
          setIsInQuestionPhase(true)
        }
      }, 800)

    }, 1500)

  }, [questionAnswered, actualQuestionIndex, mcqData, onScoreUpdate, choiceObjects, hearts, onGameStateChange, setHearts, setShowHeartBreak, completedAllQuestions, currentMcqIndex, questionsAnsweredInSession, setQuestionsAnsweredInSession, setDistanceTraveled, setIsInQuestionPhase])
  
  useFrame((_, delta) => {
    const state = gameLogicState.current
    state.frameCount++
    
    // Skip frame processing during resets or when not ready
    if (isLoadingRef.current || 
        gameStateRef.current !== 'playing' || 
        !boyRef?.current || 
        !mcqData?.length || 
        completedAllQuestions ||
        state.isResetting) {
      return
    }
    
    const currentTime = Date.now()
    
    // STEP 1: Distance calculation - only when properly initialized
    if (showQuestion && 
        !questionAnswered && 
        isInQuestionPhase && 
        state.initialized &&
        !state.isResetting) {
      
      const forwardSpeed = 10
      const distanceIncrement = forwardSpeed * delta
      
      state.distanceAccumulator += distanceIncrement
      const currentFrameDistance = Math.min(state.distanceAccumulator, distanceThreshold)
      
      // Update distance traveled state more frequently for smooth progress
      if (Math.abs(currentFrameDistance - state.lastDistanceUpdate) > DISTANCE_UPDATE_THRESHOLD || 
          state.frameCount % 2 === 0) {
        setDistanceTraveled(currentFrameDistance)
        state.lastDistanceUpdate = currentFrameDistance
      }
      
      console.log('Distance updating:', currentFrameDistance.toFixed(2), 'threshold:', distanceThreshold, 'showQ:', showQuestion, 'answered:', questionAnswered, 'phase:', isInQuestionPhase, 'initialized:', state.initialized)
    }

    // STEP 2: Check if we should show choices
    if (
      state.distanceAccumulator >= distanceThreshold &&
      !state.choicesSpawned &&
      showQuestion &&
      !questionAnswered &&
      state.initialized
    ) {
      console.log('Spawning choices at distance:', state.distanceAccumulator)
      setShowChoices(true)
      setIsInQuestionPhase(false)
      state.choicesSpawned = true

      choiceObjects.forEach((choice) => {
        if (choice.mesh) {
          choice.mesh.position.set(
            choice.fixedX,
            0.5,
            boyRef.current.position.z + choiceSpawnDistance
          )
          choice.mesh.visible = true
          choice.active = true
        }
      })
    }

    // STEP 3: Handle choice movement and collision detection
    if (showChoices && state.choicesSpawned) {
      const forwardSpeed = 10
      choiceObjects.forEach((choice, index) => {
        if (choice.mesh && choice.active) {
          choice.mesh.position.z += forwardSpeed * delta
          choice.mesh.position.x = choice.fixedX

          if (
            !questionAnswered &&
            currentTime - state.lastCollisionTime > COLLISION_COOLDOWN &&
            checkChoiceCollision(boyRef.current.position, choice.mesh, index)
          ) {
            state.lastCollisionTime = currentTime
            handleChoiceSelection(index)
          }

          if (choice.mesh.position.z > boyRef.current.position.z + choiceDespawnDistance) {
            choice.mesh.visible = false
            choice.active = false
          }
        }
      })
    }
  })
  
  return (
    <>
      {choiceObjects.map((choice, index) => (
        <primitive key={index} object={choice.mesh} />
      ))}
    </>
  )
}

export function HeartsDisplay({ hearts }) {
  return (
    <div style={{
      position: 'fixed',
      top: '50px',
      left: '20px',
      zIndex: 1000,
      display: 'flex',
      gap: '10px',
      fontSize: '30px'
    }}>
      {[...Array(3)].map((_, index) => (
        <span key={index} style={{
          color: index < hearts ? '#ff4757' : '#ddd',
          textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
          transition: 'all 0.3s ease',
          opacity: index < hearts ? 1 : 0.3,
          transform: index < hearts ? 'scale(1)' : 'scale(0.8)'
        }}>
          ❤️
        </span>
      ))}
    </div>
  )
}

export function HeartBreakAnimation({ show }) {
  if (!show) return null
  
  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 2000,
      fontSize: '100px',
      animation: 'heartBreak 2s ease-out',
      pointerEvents: 'none'
    }}>
      💔
      <style>{`
        @keyframes heartBreak {
          0% { 
            transform: translate(-50%, -50%) scale(0.5);
            opacity: 0;
          }
          20% {
            transform: translate(-50%, -50%) scale(1.5);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(1) translateY(-50px);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  )
}

export function McqUI({ 
  gameState, 
  mcqData, 
  currentMcqIndex, 
  showQuestion, 
  showChoices, 
  choiceFlashes, 
  distanceTraveled, 
  distanceThreshold,
  completedAllQuestions,
  gameSession
}) {
  // Show UI when playing OR paused
  if ((gameState !== 'playing' && gameState !== 'paused') || !mcqData.length || completedAllQuestions) {
    return null
  }
  
  const actualQuestionIndex = (gameSession.startIndex + currentMcqIndex) % mcqData.length
  const currentMcq = mcqData[actualQuestionIndex]
  const progress = Math.min((distanceTraveled / distanceThreshold) * 100, 100)
  
  if (!currentMcq || !currentMcq.answers) {
    return null
  }
  
  return (
    <>
      {showQuestion && (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          padding: '20px',
          borderRadius: '10px',
          maxWidth: '80%',
          textAlign: 'center',
          zIndex: 1000,
          border: '2px solid #4285f4'
        }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '18px' }}>
            Question {currentMcqIndex + 1} of 10 (Original Q{actualQuestionIndex + 1})
          </h3>
          <p style={{ margin: '0', fontSize: '16px' }}>{currentMcq.question}</p>
          
          <div style={{
            marginTop: '15px',
            backgroundColor: 'rgba(255, 255, 255, 0.3)',
            borderRadius: '10px',
            height: '8px',
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.5)'
          }}>
            <div 
              style={{
                backgroundColor: '#4285f4',
                height: '100%',
                width: `${Math.max(progress, 0)}%`,
                transition: 'width 0.1s ease',
                minWidth: progress > 0 ? '1px' : '0px',
                boxShadow: progress > 0 ? '0 0 4px rgba(66, 133, 244, 0.8)' : 'none'
              }} 
            />
          </div>
          
          <small style={{ display: 'block', marginTop: '5px', opacity: 0.8 }}>
            {Math.round(distanceTraveled)}m / {distanceThreshold}m - Run through the correct answer!
          </small>
        </div>
      )}
      
      {showChoices && (
        <div style={{
          position: 'absolute',
          bottom: '100px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: '20px',
          zIndex: 1000
        }}>
          {currentMcq.answers.slice(0, 3).map((answer, index) => {
            const flashClass = choiceFlashes[index]
            let backgroundColor = 'rgba(66, 133, 244, 0.9)'
            
            if (flashClass === 'correct') {
              backgroundColor = 'rgba(52, 168, 83, 0.9)'
            } else if (flashClass === 'wrong') {
              backgroundColor = 'rgba(234, 67, 53, 0.9)'
            }
            
            return (
              <div
                key={index}
                style={{
                  backgroundColor,
                  color: 'white',
                  padding: '15px 20px',
                  borderRadius: '8px',
                  minWidth: '120px',
                  textAlign: 'center',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  transition: 'all 0.3s ease',
                  transform: flashClass ? 'scale(1.05)' : 'scale(1)',
                  boxShadow: flashClass ? '0 0 20px rgba(255, 255, 255, 0.5)' : 'none'
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 'bold' }}>
                  Lane {index + 1}
                </div>
                <div style={{ fontSize: '12px', marginTop: '5px' }}>
                  {answer}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}