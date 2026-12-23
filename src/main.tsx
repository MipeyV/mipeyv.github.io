import React from 'react'
import { createRoot } from 'react-dom/client'
import Portfolio from './Portfolio'
import './portfolio.css'

createRoot(document.getElementById('root')!).render(<React.StrictMode><Portfolio /></React.StrictMode>)
