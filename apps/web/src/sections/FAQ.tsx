
import { useState } from 'react'
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'motion/react'

const questions = [
  {
    question: 'What is Bulwark?',
    answer:
      'Bulwark is a post-quantum readiness and verification tool for Stellar. It helps users understand the protection of their authorization paths.',
  },
  {
    question: 'Is Bulwark production-ready?',
    answer:
      'Not yet. Bulwark currently operates on Stellar Testnet and has not undergone an independent security audit.',
  },
  {
    question: 'What is ML-DSA?',
    answer:
      'ML-DSA is a post-quantum digital signature standard designed to resist attacks from both classical and quantum computers.',
  },
  {
    question: 'Does Bulwark replace Stellar’s cryptography?',
    answer:
      'No. Bulwark supports migration and verification without replacing Stellar’s underlying cryptography.',
  },
]

const ease = [0.22, 1, 0.36, 1] as const

function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const reduceMotion = useReducedMotion()

  const heading = 'Common questions.'

  return (
    <section
      id="faq"
      className="relative isolate overflow-hidden py-12 sm:py-16"
    >
      {/* Section divider */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#9A83FF]/30 to-transparent"
      />

      <div className="relative mx-auto max-w-[1120px] px-5 sm:px-8">
        <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-12">

          {/* ======================================
              SECTION HEADING
          ====================================== */}

          <motion.header
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 20 }
            }
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: 0.65,
              ease,
            }}
          >
            <div className="mb-4 flex items-center gap-3">
              <motion.span
                initial={
                  reduceMotion
                    ? false
                    : { scaleX: 0 }
                }
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.7,
                  ease,
                }}
                className="h-px w-8 origin-left bg-[#9A83FF]"
              />

              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#B69AFF]">
                FAQ
              </span>
            </div>

            {/* ======================================
                ONE-TIME TYPING HEADING
            ====================================== */}

            <h2
              aria-label={heading}
              className="font-['Fraunces',Georgia,serif] text-[clamp(2.3rem,4.5vw,3.8rem)] font-medium leading-[1.08] tracking-[-0.045em]"
            >
              <span aria-hidden="true">
                {'Common'.split('').map((letter, index) => (
                  <motion.span
                    key={`common-${index}`}
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0 }
                    }
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.12,
                      delay: 0.2 + index * 0.07,
                    }}
                    className="text-[#F8FAFC]"
                  >
                    {letter}
                  </motion.span>
                ))}

                {' '}

                <span className="text-[#B69AFF]">
                  {'questions.'.split('').map((letter, index) => (
                    <motion.span
                      key={`questions-${index}`}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0 }
                      }
                      whileInView={{ opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.12,
                        delay: 0.7 + index * 0.07,
                      }}
                    >
                      {letter}
                    </motion.span>
                  ))}
                </span>
              </span>
            </h2>

            <motion.p
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 10 }
              }
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.6,
                delay: 1.3,
                ease,
              }}
              className="mt-4 max-w-[340px] text-[15px] leading-[1.8] text-[#B8BACB]"
            >
              Quick answers about Bulwark,
              post-quantum protection, and our
              current scope.
            </motion.p>
          </motion.header>

          {/* ======================================
              FAQ ACCORDION
          ====================================== */}

          <div className="border-t border-white/15">
            {questions.map((item, index) => {
              const isOpen = openIndex === index

              return (
                <motion.div
                  key={item.question}
                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 14 }
                  }
                  whileInView={{
                    opacity: 1,
                    y: 0,
                  }}
                  viewport={{
                    once: true,
                    amount: 0.2,
                  }}
                  transition={{
                    duration: 0.5,
                    delay: reduceMotion
                      ? 0
                      : index * 0.08,
                    ease,
                  }}
                  className="group relative border-b border-white/15"
                >
                  {/* Animated hover highlight */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-3 left-0 w-[2px] origin-center rounded-full bg-[#B69AFF] shadow-[0_0_12px_#9A83FF] transition-transform duration-300 ${
                      isOpen
                        ? 'scale-y-100'
                        : 'scale-y-0 group-hover:scale-y-100'
                    }`}
                  />

                  <h3>
                    <button
                      type="button"
                      id={`faq-trigger-${index}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${index}`}
                      onClick={() =>
                        setOpenIndex(isOpen ? null : index)
                      }
                      className="group/trigger flex w-full items-center justify-between gap-5 py-5 pl-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B69AFF]"
                    >
                      {/* Question text */}
                      <span
                        className={`text-[16px] font-semibold leading-[1.5] tracking-[-0.015em] transition-colors duration-300 group-hover/trigger:text-white sm:text-[17px] ${
                          isOpen
                            ? 'text-white'
                            : 'text-[#D8D9E5]'
                        }`}
                      >
                        {item.question}
                      </span>

                      {/* Animated plus / minus */}
                      <span
                        aria-hidden="true"
                        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 group-hover/trigger:border-[#B69AFF]/50 group-hover/trigger:text-white ${
                          isOpen
                            ? 'border-[#B69AFF]/50 bg-[#7655E8]/20 text-white'
                            : 'border-white/15 bg-white/[0.03] text-[#B69AFF]'
                        }`}
                      >
                        <span className="absolute h-[1.5px] w-4 rounded-full bg-current" />

                        <motion.span
                          className="absolute h-4 w-[1.5px] rounded-full bg-current"
                          initial={false}
                          animate={{
                            rotate: isOpen ? 90 : 0,
                            scaleY: isOpen ? 0 : 1,
                          }}
                          transition={{
                            duration: reduceMotion ? 0 : 0.3,
                            ease,
                          }}
                        />
                      </span>
                    </button>
                  </h3>

                  {/* Animated answer */}
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-answer-${index}`}
                        role="region"
                        aria-labelledby={`faq-trigger-${index}`}
                        initial={{
                          height: 0,
                          opacity: 0,
                        }}
                        animate={{
                          height: 'auto',
                          opacity: 1,
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                        }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.4,
                          ease,
                        }}
                        className="overflow-hidden"
                      >
                        <motion.p
                          initial={
                            reduceMotion
                              ? false
                              : { y: -6 }
                          }
                          animate={{ y: 0 }}
                          transition={{
                            duration: 0.35,
                            ease,
                          }}
                          className="max-w-[600px] pb-5 pl-3 pr-10 text-[15px] leading-[1.85] text-[#B8BACB] transition-colors duration-300 hover:text-white"
                        >
                          {item.answer}
                        </motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

export default FAQ
