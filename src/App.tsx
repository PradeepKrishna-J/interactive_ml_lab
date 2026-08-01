import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ThemeToggle from './components/ThemeToggle'
import Home from './pages/Home'
import ModelDetail from './pages/ModelDetail'

function App() {
  return (
    <div className="noise min-h-screen">
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/model/:slug" element={<ModelDetail />} />
      </Routes>
      <ThemeToggle />
    </div>
  )
}

export default App
