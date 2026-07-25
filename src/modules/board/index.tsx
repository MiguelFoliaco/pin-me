
import { Header } from './header'
import { Studio } from './studio'

export const Board = () => {
    return (
        <div className='w-screen h-screen overflow-hidden bg-base-100'>

            <Header />

            <Studio />
        </div>
    )
}
