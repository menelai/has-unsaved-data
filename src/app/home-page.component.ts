import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink} from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <p class="eyebrow">Angular 22 · standalone · signals</p>
      <h1>Never lose unsaved edits again</h1>
      <p class="lead">
        The library blocks router navigation and page unload while a component reports unsaved
        data, and asks the user for confirmation first.
      </p>

      <div class="actions">
        <a class="button button--primary" routerLink="/editor">Open the demo editor</a>
        <a
          class="button"
          href="https://github.com/menelai/has-unsaved-data"
          target="_blank"
          rel="noopener"
        >
          GitHub
        </a>
      </div>
    </section>

    <section class="grid">
      <article class="card">
        <h2>1. Decorate a method</h2>
        <p>
          The decorated method is the single source of truth. Return <code>true</code> while the
          component holds unsaved data.
        </p>
        <pre class="code"><code>&#64;CheckUnsavedData()
hasUnsavedData(): boolean &#123;
  return this.form().dirty();
&#125;</code></pre>
      </article>

      <article class="card">
        <h2>2. Add the guard</h2>
        <p>
          Put <code>hasUnsavedDataGuard</code> on any route that can be left with unsaved data.
        </p>
        <pre class="code"><code>&#123;
  path: 'editor',
  component: EditorPageComponent,
  canDeactivate: [hasUnsavedDataGuard],
&#125;</code></pre>
      </article>

      <article class="card">
        <h2>3. Configure confirmation</h2>
        <p>
          Native <code>window.confirm</code> works out of the box. Provide your own dialog for
          Material, Bootstrap or anything else.
        </p>
        <pre class="code"><code>provideHasUnsavedData(&#123;
  message: 'Leave the editor?',
  confirmService: MyConfirmService,
&#125;)</code></pre>
      </article>
    </section>

    <section class="callout">
      <strong>Try it:</strong> open the editor, type anything, then click “Home”, reload the tab or
      close it. The demo uses signal forms, so the dirty state is a computed signal.
    </section>
  `,
})
export class HomePageComponent {}
