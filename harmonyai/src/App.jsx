import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/homepage'
import Alert from './pages/alert'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/alert" element={<Alert />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
