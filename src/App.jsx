import { useEffect, useMemo, useRef, useState } from 'react'
import anchorImg from './assets/anchor.png'
import fruitbasketsImg from './assets/fruitbaskets.png'
import pocketWatchImg from './assets/pocket-watch.png'
import skiImg from './assets/ski.png'
import soccerImg from './assets/soccer.png'
import './index.css'

const TRAIT_BUTTONS = [
  {
    id: 'btn1',
    label: 'Time Management',
    dataIcon: '⏱',
    imgAlt: 'Time Management',
    image: pocketWatchImg
  },
  {
    id: 'btn2',
    label: 'Communication',
    dataIcon: '💬',
    imgAlt: 'Communication',
    image: fruitbasketsImg
  },
  {
    id: 'btn3',
    label: 'Creativity',
    dataIcon: '✨',
    imgAlt: 'Creativity',
    image: skiImg
  },
  {
    id: 'btn4',
    label: 'Reliability',
    dataIcon: '🛡',
    imgAlt: 'Reliability',
    image: anchorImg
  }
]

const CELEBRATION_DURATION = 2500
const FLY_DURATION = 1000
const BALL_MOVE_DURATION = 700
const RECEIVE_MS = 350
const PASS_MS = 400

function App() {
  const fieldRef = useRef(null)
  const goalLeftRef = useRef(null)
  const goalRightRef = useRef(null)
  const ballWrapperRef = useRef(null)
  const ballRef = useRef(null)
  const ballParticlesRef = useRef(null)
  const traitFlyRef = useRef(null)
  const traitsDisplayRef = useRef(null)
  const celebrationRef = useRef(null)
  const celebrationParticlesRef = useRef(null)
  const buttonRefs = useRef({})
  const timeoutsRef = useRef(new Set())
  const isAnimatingRef = useRef(false)

  const [ballAt, setBallAt] = useState('left-goal')
  const [passedButtons, setPassedButtons] = useState([])
  const [traitLog, setTraitLog] = useState([])
  const [isCelebrating, setIsCelebrating] = useState(false)

  const registerButtonRef = useMemo(() => {
    return (id) => (node) => {
      if (node) {
        buttonRefs.current[id] = node
      }
    }
  }, [])

  useEffect(() => {
    addParticleAnimation()
    placeBallAtLeftGoal(false)
    return () => {
      timeoutsRef.current.forEach((id) => window.clearTimeout(id))
      timeoutsRef.current.clear()
    }
  }, [])

  // AI use: position/particle math section only (see comment below). Rest is my code.
  // ========== POSITION & PARTICLE MATH (AI-assisted) ==========
  // Center position of element relative to field, particle angles/distances, fly-to-goal coords

  function getCenter(el) {
    if (!el || !fieldRef.current) return { x: 0, y: 0 }
    const rect = el.getBoundingClientRect()
    const fieldRect = fieldRef.current.getBoundingClientRect()
    return {
      x: rect.left - fieldRect.left + rect.width / 2 - 28,
      y: rect.top - fieldRect.top + rect.height / 2 - 28
    }
  }

  function createSpawnParticles() {
    if (!ballParticlesRef.current) return
    ballParticlesRef.current.innerHTML = ''
    const count = 8
    for (let i = 0; i < count; i += 1) {
      const span = document.createElement('span')
      const angle = (i / count) * Math.PI * 2
      const dist = 20 + Math.random() * 15
      span.style.setProperty('--dx', `${Math.cos(angle) * dist}px`)
      span.style.setProperty('--dy', `${Math.sin(angle) * dist}px`)
      ballParticlesRef.current.appendChild(span)
    }
  }

  function addParticleAnimation() {
    if (document.getElementById('ball-particle-style')) return
    const style = document.createElement('style')
    style.id = 'ball-particle-style'
    style.textContent = `
      .ball-spawn-particles span {
        animation: particleOut 0.8s ease-out forwards;
      }
      @keyframes particleOut {
        0% {
          opacity: 1;
          transform: translate(-50%, -50%) scale(1);
        }
        100% {
          opacity: 0;
          transform: translate(calc(-50% + var(--dx, 0)), calc(-50% + var(--dy, 0))) scale(0);
        }
      }
    `
    document.head.appendChild(style)
  }

  function flyTraitToGoal(trait, startX, startY) {
    const flyEl = traitFlyRef.current
    const target = traitsDisplayRef.current
    const field = fieldRef.current
    if (!flyEl || !target || !field) return
    flyEl.textContent = trait
    const goalRect = target.getBoundingClientRect()
    const fieldRect = field.getBoundingClientRect()
    const endX = goalRect.left - fieldRect.left + goalRect.width / 2 - 50
    const endY = goalRect.top - fieldRect.top + goalRect.height / 2
    flyEl.style.setProperty('--start-x', `${startX}px`)
    flyEl.style.setProperty('--start-y', `${startY}px`)
    flyEl.style.setProperty('--end-x', `${endX}px`)
    flyEl.style.setProperty('--end-y', `${endY}px`)
    flyEl.classList.remove('flying')
    void flyEl.offsetHeight
    flyEl.classList.add('flying')
    queueTimeout(() => flyEl.classList.remove('flying'), FLY_DURATION)
  }

  function triggerCelebration() {
    const celebrationNode = celebrationRef.current
    const particlesNode = celebrationParticlesRef.current
    if (!celebrationNode || !particlesNode) return
    particlesNode.innerHTML = ''
    const colors = ['#ffeb3b', '#ffc107', '#fff', '#4caf50', '#2196f3']
    const count = 24
    for (let i = 0; i < count; i += 1) {
      const span = document.createElement('span')
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const dist = 80 + Math.random() * 120
      span.style.setProperty('--dx', `${Math.cos(angle) * dist}px`)
      span.style.setProperty('--dy', `${Math.sin(angle) * dist}px`)
      span.style.background = colors[i % colors.length]
      span.style.boxShadow = `0 0 6px ${colors[i % colors.length]}`
      span.style.animationDelay = `${Math.random() * 0.2}s`
      particlesNode.appendChild(span)
    }
    celebrationNode.classList.remove('active')
    void celebrationNode.offsetHeight
    requestAnimationFrame(() => celebrationNode.classList.add('active'))
    queueTimeout(() => {
      celebrationNode.classList.remove('active')
      particlesNode.innerHTML = ''
    }, CELEBRATION_DURATION)
  }

  // ========== GAME LOGIC & EVENT HANDLING (my code) ==========

  function queueTimeout(fn, delay) {
    const id = window.setTimeout(() => {
      timeoutsRef.current.delete(id)
      fn()
    }, delay)
    timeoutsRef.current.add(id)
    return id
  }

  function setBallPosition(x, y) {
    if (!ballWrapperRef.current) return
    ballWrapperRef.current.style.left = `${x}px`
    ballWrapperRef.current.style.top = `${y}px`
  }

  function placeBallAtLeftGoal(withSpawnEffect) {
    const goalNode = goalLeftRef.current
    if (!goalNode) return
    const pos = getCenter(goalNode)
    pos.x += 20
    setBallPosition(pos.x, pos.y)
    if (ballWrapperRef.current) {
      ballWrapperRef.current.style.transition = 'none'
    }
    if (ballRef.current) {
      ballRef.current.classList.remove('in-flight')
      ballRef.current.style.opacity = '1'
      ballRef.current.style.transform = 'scale(1)'
    }
    if (withSpawnEffect && ballWrapperRef.current) {
      ballWrapperRef.current.classList.add('spawn')
      createSpawnParticles()
      queueTimeout(() => {
        ballWrapperRef.current && ballWrapperRef.current.classList.remove('spawn')
      }, 800)
    }
    setBallAt('left-goal')
    isAnimatingRef.current = false
  }

  function animateBallTo(x, y) {
    return new Promise((resolve) => {
      if (!ballWrapperRef.current || !ballRef.current) {
        resolve()
        return
      }
      ballRef.current.classList.add('in-flight')
      ballWrapperRef.current.style.transition = `left ${BALL_MOVE_DURATION}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${BALL_MOVE_DURATION}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`
      setBallPosition(x, y)
      queueTimeout(() => {
        ballRef.current && ballRef.current.classList.remove('in-flight')
        resolve()
      }, BALL_MOVE_DURATION)
    })
  }

  function addTraitToDisplay(trait) {
    setTraitLog((prev) => [...prev, { id: `${trait}-${prev.length}`, text: trait }])
  }

  function receiveAndPass(btnNode, trait, btnId) {
    return new Promise((resolve) => {
      if (!btnNode) {
        resolve()
        return
      }
      btnNode.classList.add('receiving')
      queueTimeout(() => {
        btnNode.classList.remove('receiving')
        btnNode.classList.add('passing')
        const btnCenter = getCenter(btnNode)
        flyTraitToGoal(trait, btnCenter.x + 28, btnCenter.y + 28)
        addTraitToDisplay(trait)
        queueTimeout(() => {
          btnNode.classList.remove('passing')
          setPassedButtons((prev) => (prev.includes(btnId) ? prev : [...prev, btnId]))
          resolve()
        }, PASS_MS)
      }, RECEIVE_MS)
    })
  }

  function handleLeftGoalClick(e) {
    e.stopPropagation()
    if (isAnimatingRef.current || ballAt !== 'left-goal') return
    isAnimatingRef.current = true
    const target = buttonRefs.current['btn1']
    const wp = target ? getCenter(target) : { x: 0, y: 0 }
    animateBallTo(wp.x, wp.y).then(() => {
      setBallAt('btn1')
      isAnimatingRef.current = false
    })
  }

  function handleButtonClick(e, index) {
    e.stopPropagation()
    if (isAnimatingRef.current) return
    const expected = `btn${index + 1}`
    if (ballAt !== expected) return
    const btnNode = buttonRefs.current[expected]
    const trait = TRAIT_BUTTONS[index].label
    isAnimatingRef.current = true
    receiveAndPass(btnNode, trait, expected).then(() => {
      if (index < TRAIT_BUTTONS.length - 1) {
        const nextId = TRAIT_BUTTONS[index + 1].id
        const wp = getCenter(buttonRefs.current[nextId])
        animateBallTo(wp.x, wp.y).then(() => {
          setBallAt(nextId)
          isAnimatingRef.current = false
        })
      } else {
        const gRight = getCenter(goalRightRef.current)
        gRight.x -= 20
        animateBallTo(gRight.x, gRight.y).then(() => {
          setBallAt('right-goal')
          isAnimatingRef.current = false
          triggerCelebration()
          setIsCelebrating(true)
        })
      }
    })
  }

  function handleRightGoalClick(e) {
    e.stopPropagation()
    if (isAnimatingRef.current || ballAt !== 'right-goal') return
    isAnimatingRef.current = true
    setTraitLog([])
    setPassedButtons([])
    setIsCelebrating(false)
    placeBallAtLeftGoal(true)
    setBallAt('left-goal')
    isAnimatingRef.current = false
  }

  const allTraitsDelivered = traitLog.length === TRAIT_BUTTONS.length

  return (
    <div className="app-shell">
      <div
        className={`field${isCelebrating ? ' celebrating' : ''}`}
        ref={fieldRef}
      >
        <div className="stripes" />
        <div className="center-circle" />

        <div
          id="goalLeft"
          className={`goal goal-left${ballAt === 'left-goal' ? ' has-ball' : ''}`}
          ref={goalLeftRef}
          onClick={handleLeftGoalClick}
        >
          <div className="goal-frame">
            <div className="goal-net" />
          </div>
          <div className="goal-line" />
        </div>

        <div
          id="goalRight"
          className={`goal goal-right${ballAt === 'right-goal' ? ' has-ball' : ''}`}
          ref={goalRightRef}
          onClick={handleRightGoalClick}
        >
          <div className="goal-frame">
            <div className="goal-net" />
          </div>
          <div className="goal-line" />
          <div
            className={`traits-display${allTraitsDelivered ? ' all-in' : ''}`}
            id="traitsDisplay"
            ref={traitsDisplayRef}
          >
            <span className="traits-label">Traits passed</span>
            <div className="traits-list">
              {traitLog.map((item) => (
                <span className="trait-item" key={item.id}>
                  {item.text}
                </span>
              ))}
            </div>
            <span
              className={`traits-summary${
                allTraitsDelivered ? ' visible' : ''
              }`}
            >
              {allTraitsDelivered ? 'All four traits delivered!' : ''}
            </span>
          </div>
        </div>

        {TRAIT_BUTTONS.map((btn, index) => (
          <button
            type="button"
            className={[
              'trait-btn',
              btn.id,
              ballAt === btn.id ? 'has-ball' : '',
              passedButtons.includes(btn.id) ? 'passed' : ''
            ]
              .filter(Boolean)
              .join(' ')}
            id={btn.id}
            key={btn.id}
            ref={registerButtonRef(btn.id)}
            data-trait={btn.label}
            data-index={index}
            data-icon={btn.dataIcon}
            onClick={(event) => handleButtonClick(event, index)}
          >
            <span className="trait-icon">
              {btn.image ? (
                <img src={btn.image} alt={btn.imgAlt} />
              ) : (
                <span className="trait-icon-fallback">{btn.dataIcon}</span>
              )}
            </span>
            <span className="trait-text">{btn.label}</span>
          </button>
        ))}

        <div className="ball-wrapper" id="ballWrapper" ref={ballWrapperRef}>
          <div className="ball-glow" />
          <div
            className="ball-spawn-particles"
            id="ballParticles"
            ref={ballParticlesRef}
          />
          <div className="ball" id="ball" ref={ballRef}>
            <img src={soccerImg} alt="Soccer ball" className="ball-img" />
          </div>
        </div>

        <div className="trait-fly" id="traitFly" ref={traitFlyRef} aria-hidden="true" />

        <div
          className="celebration"
          id="celebration"
          aria-hidden="true"
          ref={celebrationRef}
        >
          <span className="celebration-text">GOAL!</span>
          <div
            className="celebration-particles"
            id="celebrationParticles"
            ref={celebrationParticlesRef}
          />
        </div>
      </div>
    </div>
  )
}

export default App
