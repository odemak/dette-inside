import { mount } from 'svelte'
import App from './app/App.svelte'
import '@fontsource/londrina-solid/latin-400.css'
import '@fontsource/passion-one/latin-400.css'
import '@fontsource/passion-one/latin-700.css'
import './app/global.css'

mount(App, { target: document.getElementById('app')! })
