import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  function buttonClick() {
    setCount((valoreAttuale) => valoreAttuale + 1)
    // equivale a setCount(count + 1)
  }

  return (
    <div>
      <p>Hello React World!</p>
       <button
          type="button"
          className="counter"
          onClick={buttonClick}
        >
          Count is {count}
        </button>
    </div>
  )
}

export default App
