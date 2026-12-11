import React from 'react'
import { RefreshCw } from 'lucide-react'

export class AnalyticsErrorBoundary extends React.Component {
  constructor(props){super(props);this.state={failed:false,attempt:0}}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(this.state.failed)return <section className="panel analytics analytics-empty" role="alert"><strong>Não foi possível exibir a evolução.</strong><p>Seus registros continuam salvos. Tente carregar novamente.</p><button type="button" className="secondary-btn" onClick={()=>this.setState(s=>({failed:false,attempt:s.attempt+1}))}><RefreshCw size={16}/> Tentar novamente</button></section>
    return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>
  }
}
