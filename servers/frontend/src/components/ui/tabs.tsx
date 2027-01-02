
"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { motion } from "framer-motion"

import { cn } from "@/lib/utils"

type TabsContextValue = {
  value: string
}

const TabsContext = React.createContext<TabsContextValue>({ value: "" })

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
>(({ value, defaultValue, onValueChange, children, ...props }, ref) => {
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? "")
  const currentValue = value ?? internalValue

  return (
    <TabsPrimitive.Root
      ref={ref}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(nextValue) => {
        if (value === undefined) {
          setInternalValue(nextValue)
        }
        onValueChange?.(nextValue)
      }}
      {...props}
    >
      <TabsContext.Provider value={{ value: currentValue }}>
        {children}
      </TabsContext.Provider>
    </TabsPrimitive.Root>
  )
})
Tabs.displayName = TabsPrimitive.Root.displayName

type IndicatorStyle = {
  x: number
  y: number
  width: number
  height: number
}

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, children, ...props }, forwardedRef) => {
  const { value: activeValue } = React.useContext(TabsContext)
  const localRef = React.useRef<React.ElementRef<typeof TabsPrimitive.List> | null>(null)
  const [indicator, setIndicator] = React.useState<IndicatorStyle | null>(null)
  const [ready, setReady] = React.useState(false)

  const setRefs = React.useCallback(
    (node: React.ElementRef<typeof TabsPrimitive.List> | null) => {
      localRef.current = node
      if (typeof forwardedRef === "function") {
        forwardedRef(node)
      } else if (forwardedRef) {
        forwardedRef.current = node
      }
    },
    [forwardedRef]
  )

  const updateIndicator = React.useCallback(() => {
    const list = localRef.current
    if (!list) return

    const activeTrigger = list.querySelector<HTMLElement>('[data-state="active"]')
    if (!activeTrigger) {
      setIndicator(null)
      return
    }

    const listRect = list.getBoundingClientRect()
    const triggerRect = activeTrigger.getBoundingClientRect()

    setIndicator({
      x: triggerRect.left - listRect.left,
      y: triggerRect.top - listRect.top,
      width: triggerRect.width,
      height: triggerRect.height,
    })
  }, [])

  React.useLayoutEffect(() => {
    updateIndicator()
    const frame = window.requestAnimationFrame(() => {
      updateIndicator()
      setReady(true)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [activeValue, children, updateIndicator])

  React.useEffect(() => {
    const list = localRef.current
    if (!list) return

    const observer = new ResizeObserver(() => updateIndicator())
    observer.observe(list)
    Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]')).forEach((trigger) => {
      observer.observe(trigger)
    })

    window.addEventListener("resize", updateIndicator)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", updateIndicator)
    }
  }, [children, activeValue, updateIndicator])

  return (
    <TabsPrimitive.List
      ref={setRefs}
      className={cn(
        "relative inline-flex h-10 items-center justify-center rounded-md border border-white/10 bg-glass/10 p-1 text-muted-foreground shadow-sm backdrop-blur-xl",
        className
      )}
      {...props}
    >
      {indicator && (
        <motion.div
          aria-hidden="true"
          initial={false}
          className="pointer-events-none absolute left-0 top-0 z-0 rounded-sm bg-glass/25 shadow-md backdrop-blur-xl ring-1 ring-white/15"
          animate={{
            x: indicator.x,
            y: indicator.y,
            width: indicator.width,
            height: indicator.height,
          }}
          transition={
            ready
              ? { type: "tween", duration: 0.22, ease: [0.4, 0, 0.2, 1] }
              : { duration: 0 }
          }
        />
      )}
      {children}
    </TabsPrimitive.List>
  )
})
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "relative z-10 inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground",
      className
    )}
    {...props}
  >
    {children}
  </TabsPrimitive.Trigger>
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
