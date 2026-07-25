import { useState } from 'react'
import { Board } from './modules/board'

const isFirstTime = localStorage.getItem('firstTime');

function App() {

  const [firstTime, setFirstTime] = useState(isFirstTime);

  return <>
    {
      !firstTime &&
      <div className="fixed top-0 left-0 z-20 w-screen h-screen flex items-center justify-center bg-white/20">
        <div className="flex flex-col items-center">
          <h1 className="text-2xl font-bold mb-4">Bienvenido a PinMe</h1>
          <p className="text-lg mb-4">¡Esperamos que te diviertas con esta nueva herramienta!</p>
          <button className="btn btn-primary" onClick={() => {
            localStorage.setItem('firstTime', 'true');
            setFirstTime('true');
          }}
          >Comenzar</button>

          <div className='flex gap-4 mt-2'>
            <img className='h-50' src="/example.png" />
            <img className='h-50' src="/image.png" />
          </div>
        </div>
      </div>
    }
    <Board />
  </>
}

export default App
