import {it,expect,vi,afterEach} from 'vitest';
import {mount,flushPromises} from '@vue/test-utils';
import EventListView from '../src/views/EventListView.vue';
let wrapper;
afterEach(()=>{wrapper?.unmount();vi.unstubAllGlobals();});
it('adapted resource read-only view handles success, broken URL, retry and empty',async()=>{
 let resolve;const pending=new Promise(r=>resolve=r);
 const fetch=vi.fn().mockReturnValueOnce(pending).mockRejectedValueOnce(new Error('wrong port')).mockResolvedValueOnce(new Response('[]',{headers:{'Content-Type':'application/json'}}));vi.stubGlobal('fetch',fetch);
 wrapper=mount(EventListView);expect(wrapper.text()).toContain('Loading events');resolve(new Response(JSON.stringify([{id:1,title:'Test workshop',description:'Fictional',date:'2027-01-15'}]),{headers:{'Content-Type':'application/json'}}));await flushPromises();expect(fetch.mock.calls[0][0]).toBe('/api/v1/events');expect(wrapper.get('time').attributes('datetime')).toBe('2027-01-15');
 wrapper.unmount();wrapper=mount(EventListView);await flushPromises();expect(wrapper.get('[role=alert]').text()).toContain('Cannot reach');await wrapper.get('button').trigger('click');await flushPromises();expect(wrapper.text()).toContain('No events are available');
});
