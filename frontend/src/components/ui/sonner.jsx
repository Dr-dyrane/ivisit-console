import { Toaster as Sonner, toast } from "sonner"
import { useTheme } from "../../contexts/ThemeContext"
import "./consoleToast.css"

const safeEdge = (edge, gap) => `max(${gap}px, env(safe-area-inset-${edge}, 0px))`
const offsets = (gap) => ({
  top: `calc(var(--console-toast-top-clearance, 0px) + env(safe-area-inset-top, 0px) + ${gap}px)`,
  right: safeEdge("right", gap),
  left: safeEdge("left", gap),
  bottom: safeEdge("bottom", gap),
})

const Toaster = (props) => {
  const { theme } = useTheme()

  return (
    <Sonner
      theme={theme}
      className="console-toaster"
      duration={3500}
      visibleToasts={2}
      gap={8}
      offset={offsets(20)}
      mobileOffset={offsets(12)}
      {...props}
    />
  )
}

export { Toaster, toast }
